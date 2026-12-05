/**
 * Exporta o catálogo do banco para vitrine/data/catalog.json.
 *
 * Por quê: o GitHub Pages só serve arquivos estáticos (não existe banco de dados lá).
 * Então "fotografamos" os dados públicos da loja em um JSON, que a vitrine lê no build.
 *
 * O que é exportado: só dados PÚBLICOS (produtos publicados, categorias, criadores,
 * avaliações, cupons ativos). Nada de usuários, e-mails, pedidos ou caminhos dos arquivos 3D privados.
 *
 * Uso: npm run vitrine:data   (requer DATABASE_URL apontando para um banco com o seed)
 */
import "dotenv/config";
import fs from "node:fs";
import path from "node:path";
import postgres from "postgres";

const sql = postgres(process.env.DATABASE_URL!, { max: 1 });

async function main() {
  // Categorias + quantidade de produtos publicados em cada uma
  const categories = await sql`
    select c.slug, c.name, c.icon, c.description, c.featured, c.position,
           (select count(*)::int from products p where p.category_id = c.id and p.status = 'published') as count
    from categories c order by c.position, c.name`;

  // Criadores + estatísticas agregadas dos produtos deles (mesma lógica de getPopularCreators)
  const creators = await sql`
    select cr.slug, cr.name, cr.avatar_color as "avatarColor", cr.location, cr.bio,
           count(p.id)::int as "productsCount",
           coalesce(sum(p.sales_count), 0)::int as sales,
           coalesce(round(avg(nullif(p.rating_avg, 0)), 1), 0)::float as rating
    from creators cr
    left join products p on p.creator_id = cr.id and p.status = 'published'
    group by cr.id order by sales desc`;

  // Produtos publicados com tudo que a página do produto mostra
  const products = await sql`
    select p.id, p.slug, p.title, p.short_description as "shortDescription", p.description,
           p.price_cents as "priceCents", p.compare_at_price_cents as "compareAtPriceCents",
           p.featured, p.tags, p.material, p.layer_height as "layerHeight", p.infill, p.supports,
           p.printer, p.print_time as "printTime", p.dimensions, p.pieces_count as "piecesCount",
           p.license, p.preview_model_url as "previewModelUrl", p.sales_count as "salesCount",
           p.rating_avg::float as "ratingAvg", p.rating_count as "ratingCount",
           coalesce(p.published_at, p.created_at) as "publishedAt",
           c.slug as "categorySlug", c.name as "categoryName",
           cr.slug as "creatorSlug", cr.name as "creatorName",
           coalesce((select json_agg(json_build_object('url', i.url, 'alt', i.alt) order by i.position) from product_images i where i.product_id = p.id), '[]') as images,
           -- Só metadados dos arquivos (formato, nome, tamanho): o arquivo em si continua privado
           coalesce((select json_agg(json_build_object('format', f.format, 'filename', f.filename, 'sizeBytes', f.size_bytes) order by f.format) from product_files f where f.product_id = p.id), '[]') as files
    from products p
    left join categories c on c.id = p.category_id
    left join creators cr on cr.id = p.creator_id
    where p.status = 'published'
    order by p.featured desc, p.sales_count desc`;

  // Avaliações (só primeiro nome + inicial do sobrenome, para não expor nomes completos)
  const reviews = await sql`
    select r.product_id as "productId", r.rating, r.comment, r.created_at as "createdAt", u.name as "userName"
    from reviews r join users u on u.id = r.user_id
    join products p on p.id = r.product_id and p.status = 'published'
    order by r.created_at desc`;
  const shortName = (n: string) => { const [a, ...rest] = n.trim().split(/\s+/); return rest.length ? `${a} ${rest[rest.length - 1][0]}.` : a; };

  // Só entram produtos cujas imagens e prévia 3D estão em /public/demo (publicadas junto com a vitrine).
  // Produtos cadastrados pelo painel guardam imagens no storage do servidor, que não existe no GitHub Pages.
  const isStatic = (u: string | null) => !!u && u.startsWith("/demo/");
  const visible = products.filter((p) => isStatic(p.previewModelUrl) && p.images.length > 0 && p.images.every((i: { url: string }) => isStatic(i.url)));

  // Recalcula contagens e estatísticas só com os produtos visíveis
  for (const c of categories) c.count = visible.filter((p) => p.categorySlug === c.slug).length;
  for (const cr of creators) {
    const mine = visible.filter((p) => p.creatorSlug === cr.slug);
    const rated = mine.filter((p) => p.ratingAvg > 0);
    cr.productsCount = mine.length;
    cr.sales = mine.reduce((t, p) => t + p.salesCount, 0);
    cr.rating = rated.length ? Math.round((rated.reduce((t, p) => t + p.ratingAvg, 0) / rated.length) * 10) / 10 : 0;
  }
  creators.sort((a, b) => b.sales - a.sales);

  const coupons = await sql`
    select code, type, value, min_subtotal_cents as "minSubtotalCents"
    from coupons where active and (expires_at is null or expires_at > now()) and (max_uses is null or used_count < max_uses)`;

  // Contas de teste automatizado (teste<número>@exemplo.com) não entram na contagem
  const [{ makers }] = await sql`select count(*)::int as makers from users where email not like 'teste%@exemplo.com'`;

  const data = {
    generatedAt: new Date().toISOString(),
    makers,
    categories,
    creators,
    products: visible.map((p) => ({
      ...p,
      reviews: reviews.filter((r) => r.productId === p.id).slice(0, 50).map((r) => ({ rating: r.rating, comment: r.comment, createdAt: r.createdAt, userName: shortName(r.userName) })),
    })),
    coupons,
  };
  const out = path.join(process.cwd(), "vitrine/data/catalog.json");
  fs.writeFileSync(out, JSON.stringify(data));
  console.log(`✔ ${visible.length} produtos, ${categories.length} categorias, ${creators.length} criadores → ${out}`);
  await sql.end();
}
main().catch((e) => { console.error(e); process.exit(1); });
