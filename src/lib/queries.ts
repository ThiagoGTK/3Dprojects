/**
 * Consultas de leitura do catálogo (vitrine, busca, filtros, página de produto).
 * Ficam centralizadas aqui para serem reutilizadas por páginas e rotas.
 */
import "server-only";
import { and, asc, desc, eq, gte, inArray, lte, ne, sql, type SQL } from "drizzle-orm";
import { db } from "@/db";
import { categories, creators, entitlements, favorites, productFiles, productImages, products, reviews, users } from "@/db/schema";

/** Campos usados pelos cards de produto. A imagem de capa vem de uma subconsulta. */
const cardFields = {
  id: products.id,
  slug: products.slug,
  title: products.title,
  priceCents: products.priceCents,
  compareAtPriceCents: products.compareAtPriceCents,
  ratingAvg: products.ratingAvg,
  ratingCount: products.ratingCount,
  salesCount: products.salesCount,
  publishedAt: products.publishedAt,
  categoryName: categories.name,
  categorySlug: categories.slug,
  creatorName: creators.name,
  image: sql<string | null>`(select pi.url from product_images pi where pi.product_id = "products"."id" order by pi.position asc limit 1)`,
};
export type ProductCardData = {
  id: string; slug: string; title: string; priceCents: number; compareAtPriceCents: number | null;
  ratingAvg: string; ratingCount: number; salesCount: number; publishedAt: Date | null;
  categoryName: string | null; categorySlug: string | null; creatorName: string | null; image: string | null;
};

export const SORTS = {
  relevancia: "Relevância",
  "mais-vendidos": "Mais vendidos",
  recentes: "Mais recentes",
  "menor-preco": "Menor preço",
  "maior-preco": "Maior preço",
  "melhor-avaliados": "Melhor avaliados",
} as const;
export type SortKey = keyof typeof SORTS;

export type ListParams = {
  q?: string;
  category?: string; // slug
  creator?: string; // slug
  price?: "gratis" | "pagos";
  min?: number; // em reais
  max?: number;
  rating?: number; // nota mínima
  sort?: SortKey;
  page?: number;
  perPage?: number;
};

/** Busca "inteligente": ignora acentos, procura em título/descrição/tags/categoria e tolera erros de digitação (pg_trgm). */
function searchCondition(q: string): SQL {
  const term = `%${q.toLowerCase()}%`;
  return sql`(
    unaccent(lower(${products.title})) like unaccent(${term})
    or unaccent(lower(${products.shortDescription})) like unaccent(${term})
    or unaccent(lower(array_to_string(${products.tags}, ' '))) like unaccent(${term})
    or unaccent(lower(coalesce(${categories.name}, ''))) like unaccent(${term})
    or unaccent(lower(coalesce(${creators.name}, ''))) like unaccent(${term})
    or word_similarity(unaccent(lower(${q})), unaccent(lower(${products.title}))) > 0.45
  )`;
}

export async function listProducts(p: ListParams = {}) {
  const page = Math.max(1, p.page ?? 1);
  const perPage = Math.min(48, p.perPage ?? 24);
  const where: SQL[] = [eq(products.status, "published")];
  const q = p.q?.trim().slice(0, 80);
  if (q) where.push(searchCondition(q));
  if (p.category) where.push(eq(categories.slug, p.category));
  if (p.creator) where.push(eq(creators.slug, p.creator));
  if (p.price === "gratis") where.push(eq(products.priceCents, 0));
  if (p.price === "pagos") where.push(sql`${products.priceCents} > 0`);
  if (p.min != null && !Number.isNaN(p.min)) where.push(gte(products.priceCents, Math.round(p.min * 100)));
  if (p.max != null && !Number.isNaN(p.max)) where.push(lte(products.priceCents, Math.round(p.max * 100)));
  if (p.rating) where.push(sql`${products.ratingAvg} >= ${p.rating}`);

  const order: SQL[] = (() => {
    switch (p.sort) {
      case "mais-vendidos": return [desc(products.salesCount)];
      case "recentes": return [desc(products.publishedAt)];
      case "menor-preco": return [asc(products.priceCents), desc(products.salesCount)];
      case "maior-preco": return [desc(products.priceCents)];
      case "melhor-avaliados": return [desc(products.ratingAvg), desc(products.ratingCount)];
      default:
        // Relevância: com busca, prioriza similaridade do título; senão destaque + vendas
        return q
          ? [sql`word_similarity(unaccent(lower(${q})), unaccent(lower(${products.title}))) desc`, desc(products.salesCount)]
          : [desc(products.featured), desc(products.salesCount)];
    }
  })();

  const base = db
    .select(cardFields)
    .from(products)
    .leftJoin(categories, eq(categories.id, products.categoryId))
    .leftJoin(creators, eq(creators.id, products.creatorId))
    .where(and(...where));

  const [items, [{ total }]] = await Promise.all([
    base.orderBy(...order, asc(products.id)).limit(perPage).offset((page - 1) * perPage),
    db
      .select({ total: sql<number>`count(*)::int` })
      .from(products)
      .leftJoin(categories, eq(categories.id, products.categoryId))
      .leftJoin(creators, eq(creators.id, products.creatorId))
      .where(and(...where)),
  ]);
  return { items: items as ProductCardData[], total, page, perPage, pages: Math.max(1, Math.ceil(total / perPage)) };
}

/** Sugestões rápidas para o autocompletar da barra de busca. */
export async function searchSuggestions(q: string) {
  if (q.trim().length < 2) return [];
  return (await listProducts({ q, perPage: 6 })).items;
}

export async function getCategories() {
  return db
    .select({
      id: categories.id, name: categories.name, slug: categories.slug, icon: categories.icon, description: categories.description,
      featured: categories.featured, position: categories.position,
      count: sql<number>`(select count(*)::int from products p where p.category_id = "categories"."id" and p.status = 'published')`,
    })
    .from(categories)
    .orderBy(asc(categories.position), asc(categories.name));
}

export async function getCategoryBySlug(slug: string) {
  const [c] = await db.select().from(categories).where(eq(categories.slug, slug)).limit(1);
  return c ?? null;
}

/** Produto completo para a página individual. */
export async function getProductBySlug(slug: string) {
  const p = await db.query.products.findFirst({
    where: and(eq(products.slug, slug), eq(products.status, "published")),
    with: {
      category: true,
      creator: true,
      images: { orderBy: [asc(productImages.position)] },
      files: { columns: { id: true, filename: true, format: true, sizeBytes: true }, orderBy: [asc(productFiles.format)] },
    },
  });
  return p ?? null;
}

export async function getProductReviews(productId: string) {
  return db
    .select({ id: reviews.id, rating: reviews.rating, comment: reviews.comment, createdAt: reviews.createdAt, userName: users.name, userId: reviews.userId })
    .from(reviews)
    .innerJoin(users, eq(users.id, reviews.userId))
    .where(eq(reviews.productId, productId))
    .orderBy(desc(reviews.createdAt))
    .limit(50);
}

/** Relacionados: mesma categoria ou mesmas tags, excluindo o próprio produto. */
export async function getRelatedProducts(productId: string, categoryId: string | null, tags: string[], limit = 4) {
  const rows = await db
    .select(cardFields)
    .from(products)
    .leftJoin(categories, eq(categories.id, products.categoryId))
    .leftJoin(creators, eq(creators.id, products.creatorId))
    .where(
      and(
        eq(products.status, "published"),
        ne(products.id, productId),
        sql`(${products.categoryId} = ${categoryId} or ${products.tags} && string_to_array(${tags.join("|")}, '|'))`,
      ),
    )
    .orderBy(sql`(${products.categoryId} = ${categoryId}) desc`, desc(products.salesCount))
    .limit(limit);
  return rows as ProductCardData[];
}

export async function getCardsByIds(ids: string[]) {
  if (!ids.length) return [];
  return (await db
    .select(cardFields)
    .from(products)
    .leftJoin(categories, eq(categories.id, products.categoryId))
    .leftJoin(creators, eq(creators.id, products.creatorId))
    .where(and(inArray(products.id, ids), eq(products.status, "published")))) as ProductCardData[];
}

export async function getPopularCreators(limit = 6) {
  return db
    .select({
      id: creators.id, name: creators.name, slug: creators.slug, avatarColor: creators.avatarColor, location: creators.location, bio: creators.bio,
      productsCount: sql<number>`count(${products.id})::int`,
      sales: sql<number>`coalesce(sum(${products.salesCount}),0)::int`,
      rating: sql<string>`coalesce(round(avg(nullif(${products.ratingAvg},0)),1),0)`,
    })
    .from(creators)
    .leftJoin(products, and(eq(products.creatorId, creators.id), eq(products.status, "published")))
    .groupBy(creators.id)
    .orderBy(desc(sql`coalesce(sum(${products.salesCount}),0)`))
    .limit(limit);
}

export async function getCreatorBySlug(slug: string) {
  const [c] = await db.select().from(creators).where(eq(creators.slug, slug)).limit(1);
  return c ?? null;
}

/** Avaliações de destaque para a seção "O que dizem nossos clientes". */
export async function getTestimonials(limit = 6) {
  return db
    .select({ id: reviews.id, rating: reviews.rating, comment: reviews.comment, userName: users.name, productTitle: products.title, productSlug: products.slug })
    .from(reviews)
    .innerJoin(users, eq(users.id, reviews.userId))
    .innerJoin(products, eq(products.id, reviews.productId))
    .where(and(gte(reviews.rating, 5), sql`length(${reviews.comment}) > 40`))
    .orderBy(desc(reviews.createdAt))
    .limit(limit);
}

/** O usuário tem acesso aos arquivos deste produto? */
export async function hasEntitlement(userId: string, productId: string) {
  const [e] = await db.select({ id: entitlements.id }).from(entitlements).where(and(eq(entitlements.userId, userId), eq(entitlements.productId, productId))).limit(1);
  return Boolean(e);
}

export async function getFavoriteIds(userId: string) {
  const rows = await db.select({ id: favorites.productId }).from(favorites).where(eq(favorites.userId, userId));
  return rows.map((r) => r.id);
}

export async function getStoreStats() {
  const [r] = await db
    .select({
      products: sql<number>`count(*)::int`,
      free: sql<number>`count(*) filter (where ${products.priceCents} = 0)::int`,
      downloads: sql<number>`coalesce(sum(${products.salesCount}),0)::int`,
    })
    .from(products)
    .where(eq(products.status, "published"));
  const [{ makers }] = await db.select({ makers: sql<number>`count(*)::int` }).from(users);
  return { ...r, makers };
}
