/**
 * /modelo/[slug] — página individual do produto.
 * Inclui SEO completo: metadados, Open Graph com imagem e dados estruturados (JSON-LD Product).
 */
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronRight, Clock, Download, FileBox, Layers, Lock, Package, Printer, Ruler, ShieldCheck, Sparkles, Zap } from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { getFavoriteIds, getProductBySlug, getProductReviews, getRelatedProducts, hasEntitlement } from "@/lib/queries";
import { compactNumber, formatBytes, formatDate, formatPrice, siteUrl } from "@/lib/utils";
import { claimFreeAction } from "@/app/actions/engagement";
import { ProductGallery } from "@/components/product/gallery";
import { AddToCartButton } from "@/components/product/add-to-cart-button";
import { FavoriteButton } from "@/components/product/favorite-button";
import { ReviewForm } from "@/components/product/review-form";
import { ProductGrid } from "@/components/product/product-card";
import { Stars } from "@/components/ui/rating";
import { SubmitButton } from "@/components/ui/submit-button";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await getProductBySlug((await params).slug);
  if (!p) return { title: "Modelo não encontrado" };
  const img = p.images[0]?.url;
  return {
    title: `${p.title} — arquivo STL para impressão 3D`,
    description: p.shortDescription,
    keywords: [...p.tags, "stl", "3mf", "impressão 3d", p.category?.name ?? ""],
    alternates: { canonical: `/modelo/${p.slug}` },
    openGraph: { title: p.title, description: p.shortDescription, images: img ? [{ url: img, width: 1200, height: 900 }] : [], type: "website" },
    twitter: { card: "summary_large_image", title: p.title, description: p.shortDescription, images: img ? [img] : [] },
  };
}

export default async function ProductPage({ params }: Props) {
  const p = await getProductBySlug((await params).slug);
  if (!p) notFound();
  const user = await getCurrentUser();
  const [reviews, related, owned, favs] = await Promise.all([
    getProductReviews(p.id),
    getRelatedProducts(p.id, p.categoryId, p.tags),
    user ? hasEntitlement(user.id, p.id) : Promise.resolve(false),
    user ? getFavoriteIds(user.id) : Promise.resolve([]),
  ]);
  const free = p.priceCents === 0;
  const rating = Number(p.ratingAvg);
  const off = p.compareAtPriceCents && p.compareAtPriceCents > p.priceCents ? Math.round((1 - p.priceCents / p.compareAtPriceCents) * 100) : 0;
  const formats = [...new Set(p.files.map((f) => f.format))];
  const totalSize = p.files.reduce((t, f) => t + f.sizeBytes, 0);
  const myReview = user ? reviews.find((r) => r.userId === user.id) : undefined;
  const cartItem = { id: p.id, slug: p.slug, title: p.title, priceCents: p.priceCents, image: p.images[0]?.url ?? null };
  // Distribuição das notas (barra de 5 a 1 estrela)
  const dist = [5, 4, 3, 2, 1].map((n) => ({ n, c: reviews.filter((r) => r.rating === n).length }));

  // Dados estruturados para o Google (rich results de produto)
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: p.title,
    description: p.shortDescription,
    image: p.images.map((i) => (i.url.startsWith("http") ? i.url : `${siteUrl()}${i.url}`)),
    sku: p.id,
    category: p.category?.name,
    brand: { "@type": "Brand", name: p.creator?.name ?? "Forja3D" },
    offers: { "@type": "Offer", price: (p.priceCents / 100).toFixed(2), priceCurrency: "BRL", availability: "https://schema.org/InStock", url: `${siteUrl()}/modelo/${p.slug}` },
    ...(p.ratingCount > 0 ? { aggregateRating: { "@type": "AggregateRating", ratingValue: rating.toFixed(1), reviewCount: p.ratingCount } } : {}),
  };

  const specs = [
    { i: Layers, l: "Material recomendado", v: p.material },
    { i: Ruler, l: "Altura de camada", v: p.layerHeight },
    { i: Sparkles, l: "Preenchimento", v: p.infill },
    { i: Printer, l: "Impressora utilizada", v: p.printer },
    { i: Clock, l: "Tempo de impressão", v: p.printTime },
    { i: Package, l: "Suportes", v: p.supports ? "Necessários" : "Não necessários" },
    { i: Ruler, l: "Dimensões", v: p.dimensions },
    { i: FileBox, l: "Peças", v: String(p.piecesCount) },
  ].filter((s) => s.v);

  return (
    <div className="container-x py-8">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <nav className="mb-6 flex flex-wrap items-center gap-1 text-sm text-subtle" aria-label="Trilha">
        <Link href="/" className="hover:text-fg">Início</Link><ChevronRight className="size-4" />
        <Link href="/modelos" className="hover:text-fg">Modelos</Link><ChevronRight className="size-4" />
        {p.category && <><Link href={`/categorias/${p.category.slug}`} className="hover:text-fg">{p.category.name}</Link><ChevronRight className="size-4" /></>}
        <span className="truncate text-muted">{p.title}</span>
      </nav>

      <div className="grid gap-10 lg:grid-cols-[1.35fr_1fr]">
        <ProductGallery images={p.images.map((i) => ({ url: i.url, alt: i.alt }))} title={p.title} previewUrl={p.previewModelUrl} />

        {/* ---------- Coluna de compra ---------- */}
        <div className="lg:sticky lg:top-24 lg:self-start">
          {p.category && <Link href={`/categorias/${p.category.slug}`} className="text-xs font-semibold uppercase tracking-wider text-accent">{p.category.name}</Link>}
          <h1 className="mt-2 text-3xl font-bold leading-tight tracking-tight">{p.title}</h1>
          {p.creator && <p className="mt-2 text-sm text-muted">por <Link href={`/criadores/${p.creator.slug}`} className="font-medium text-fg hover:text-accent">{p.creator.name}</Link></p>}
          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted">
            <a href="#avaliacoes" className="flex items-center gap-1.5 hover:text-fg"><Stars value={rating} /> {rating > 0 ? rating.toFixed(1) : "Sem notas"} ({p.ratingCount} avaliações)</a>
            <span>{compactNumber(p.salesCount)} {free ? "downloads" : "vendas"}</span>
          </div>
          <p className="mt-4 text-muted">{p.shortDescription}</p>

          <div className="card mt-6 p-5">
            <div className="flex items-end gap-3">
              <span className={`text-4xl font-extrabold ${free ? "text-success" : ""}`}>{free ? "Grátis" : formatPrice(p.priceCents)}</span>
              {off > 0 && <><span className="pb-1 text-subtle line-through">{formatPrice(p.compareAtPriceCents!)}</span><span className="badge mb-1.5 bg-pink-500 text-white">-{off}%</span></>}
            </div>
            {!free && <p className="mt-1 text-xs text-subtle">Pague com PIX ou cartão de crédito em até 12x</p>}

            <div className="mt-5 space-y-2.5">
              {owned ? (
                <Link href={`/conta/biblioteca#${p.slug}`} className="btn-primary btn-lg w-full"><Download className="size-5" /> Você já possui — baixar arquivos</Link>
              ) : free ? (
                <form action={claimFreeAction}>
                  <input type="hidden" name="productId" value={p.id} />
                  <SubmitButton className="btn-primary btn-lg w-full" pendingText="Adicionando…"><Download className="size-5" /> Baixar grátis</SubmitButton>
                </form>
              ) : (
                <>
                  <AddToCartButton variant="buy" item={cartItem} />
                  <AddToCartButton variant="full" item={cartItem} />
                </>
              )}
              <FavoriteButton productId={p.id} initial={favs.includes(p.id)} withLabel className="w-full" />
            </div>

            <ul className="mt-5 space-y-2 border-t border-line pt-4 text-sm text-muted">
              <li className="flex items-center gap-2"><Zap className="size-4 text-accent" /> Download liberado após a confirmação do pagamento</li>
              <li className="flex items-center gap-2"><Lock className="size-4 text-accent" /> Arquivos protegidos — acesso exclusivo do comprador</li>
              <li className="flex items-center gap-2"><ShieldCheck className="size-4 text-accent" /> Licença: {p.license}</li>
            </ul>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2 text-sm">
            <span className="text-subtle">Formatos:</span>
            {(["STL", "3MF", "OBJ"] as const).map((f) => (
              <span key={f} className={`badge border ${formats.includes(f) ? "border-accent/40 bg-accent/10 text-accent" : "border-line text-subtle line-through"}`}>{f}</span>
            ))}
            {totalSize > 0 && <span className="text-subtle">· {formatBytes(totalSize)}</span>}
          </div>
        </div>
      </div>

      {/* ---------- Descrição + especificações ---------- */}
      <div className="mt-14 grid gap-10 lg:grid-cols-[1.35fr_1fr]">
        <section>
          <h2 className="mb-4 text-xl font-bold">Descrição</h2>
          <div className="prose-dark">{p.description.split(/\n{2,}/).map((para, i) => <p key={i}>{para}</p>)}</div>
          {p.tags.length > 0 && (
            <div className="mt-4 flex flex-wrap gap-2">
              {p.tags.map((t) => <Link key={t} href={`/modelos?q=${encodeURIComponent(t)}`} className="badge border border-line bg-surface-2 text-muted hover:text-fg">#{t}</Link>)}
            </div>
          )}
        </section>
        <div className="space-y-6">
          <section className="card p-5">
            <h2 className="mb-4 font-bold">Informações de impressão</h2>
            <dl className="divide-y divide-line">
              {specs.map(({ i: Icon, l, v }) => (
                <div key={l} className="flex items-center gap-3 py-2.5 text-sm">
                  <Icon className="size-4 text-primary" /><dt className="flex-1 text-muted">{l}</dt><dd className="font-medium">{v}</dd>
                </div>
              ))}
            </dl>
          </section>
          <section className="card p-5">
            <h2 className="mb-4 font-bold">Arquivos incluídos</h2>
            {p.files.length ? (
              <ul className="space-y-2 text-sm">
                {p.files.map((f) => (
                  <li key={f.id} className="flex items-center gap-3 rounded-xl bg-surface-2 px-3 py-2.5">
                    <span className="badge bg-primary/15 text-primary">{f.format}</span>
                    <span className="flex-1 truncate">{f.filename}</span>
                    <span className="text-subtle">{formatBytes(f.sizeBytes)}</span>
                    {!owned && <Lock className="size-3.5 text-subtle" />}
                  </li>
                ))}
              </ul>
            ) : <p className="text-sm text-muted">Arquivos em preparação.</p>}
            <p className="mt-3 text-xs text-subtle">Publicado em {formatDate(p.publishedAt ?? p.createdAt)}</p>
          </section>
        </div>
      </div>

      {/* ---------- Avaliações ---------- */}
      <section id="avaliacoes" className="mt-16 scroll-mt-24">
        <h2 className="mb-6 text-2xl font-bold">Avaliações dos compradores</h2>
        <div className="grid gap-8 lg:grid-cols-[300px_1fr]">
          <div className="space-y-5">
            <div className="card p-5 text-center">
              <p className="text-5xl font-extrabold">{rating > 0 ? rating.toFixed(1) : "—"}</p>
              <div className="mt-2 flex justify-center"><Stars value={rating} size={18} /></div>
              <p className="mt-1 text-sm text-subtle">{p.ratingCount} avaliações</p>
              <div className="mt-4 space-y-1.5">
                {dist.map(({ n, c }) => (
                  <div key={n} className="flex items-center gap-2 text-xs text-muted">
                    <span className="w-3">{n}</span>
                    <div className="h-2 flex-1 overflow-hidden rounded-full bg-surface-3"><div className="h-full rounded-full bg-amber-400" style={{ width: `${reviews.length ? (c / reviews.length) * 100 : 0}%` }} /></div>
                    <span className="w-6 text-right">{c}</span>
                  </div>
                ))}
              </div>
            </div>
            {owned ? (
              <ReviewForm productId={p.id} existing={myReview ? { rating: myReview.rating, comment: myReview.comment } : undefined} />
            ) : (
              <p className="card p-4 text-sm text-muted">{user ? "Somente quem comprou ou baixou este modelo pode avaliá-lo." : <><Link href={`/entrar?next=/modelo/${p.slug}`} className="text-accent hover:underline">Entre</Link> e adquira o modelo para avaliá-lo.</>}</p>
            )}
          </div>
          <div className="space-y-3">
            {reviews.length === 0 && <p className="card p-6 text-muted">Ainda não há avaliações. Seja o primeiro a avaliar!</p>}
            {reviews.map((r) => (
              <article key={r.id} className="card p-5">
                <div className="flex items-center gap-3">
                  <span className="grid size-9 place-items-center rounded-full bg-surface-3 text-xs font-bold">{r.userName.split(" ").map((w) => w[0]).slice(0, 2).join("")}</span>
                  <div className="flex-1">
                    <p className="text-sm font-semibold">{r.userName} <span className="badge ml-1 bg-success/10 text-[10px] text-success">Comprador verificado</span></p>
                    <p className="text-xs text-subtle">{formatDate(r.createdAt)}</p>
                  </div>
                  <Stars value={r.rating} />
                </div>
                {r.comment && <p className="mt-3 text-sm leading-relaxed text-muted">{r.comment}</p>}
              </article>
            ))}
          </div>
        </div>
      </section>

      {related.length > 0 && (
        <section className="mt-16">
          <h2 className="mb-6 text-2xl font-bold">Produtos relacionados</h2>
          <ProductGrid items={related} favorites={favs} />
        </section>
      )}
    </div>
  );
}
