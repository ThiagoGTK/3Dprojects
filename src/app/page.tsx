/**
 * Página inicial (vitrine). Server Component: busca tudo no banco em paralelo.
 * `revalidate = 60` -> a página é regenerada no máximo a cada 60 segundos (rápida e atualizada).
 */
import Link from "next/link";
import { ArrowRight, BadgePercent, Download, Quote, Sparkles, Users } from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { getCategories, getFavoriteIds, getPopularCreators, getStoreStats, getTestimonials, listProducts } from "@/lib/queries";
import { compactNumber } from "@/lib/utils";
import { ProductGrid } from "@/components/product/product-card";
import { SectionHeader } from "@/components/ui/section-header";
import { CategoryIcon } from "@/components/ui/category-icon";
import { Stars } from "@/components/ui/rating";
import { NewsletterForm } from "@/components/layout/newsletter-form";
import { HeroViewer } from "@/components/home/hero-viewer";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const user = await getCurrentUser();
  const [best, recent, free, cats, creators, testimonials, stats, favs] = await Promise.all([
    listProducts({ sort: "mais-vendidos", price: "pagos", perPage: 8 }),
    listProducts({ sort: "recentes", perPage: 8 }),
    listProducts({ price: "gratis", sort: "mais-vendidos", perPage: 4 }),
    getCategories(),
    getPopularCreators(4),
    getTestimonials(3),
    getStoreStats(),
    user ? getFavoriteIds(user.id) : Promise.resolve([]),
  ]);
  const featuredCats = cats.filter((c) => c.featured).slice(0, 8);

  return (
    <>
      {/* ====================== HERO ====================== */}
      <section className="relative overflow-hidden border-b border-line">
        <div className="bg-grid absolute inset-0 [mask-image:radial-gradient(ellipse_at_center,black_30%,transparent_75%)]" />
        <div className="absolute -left-40 top-0 size-[500px] rounded-full bg-primary/25 blur-[120px]" />
        <div className="absolute -right-40 bottom-0 size-[500px] rounded-full bg-accent/15 blur-[120px]" />
        <div className="container-x relative grid items-center gap-10 py-14 lg:grid-cols-2 lg:py-20">
          <div className="animate-fade-up">
            <span className="badge mb-5 border border-primary/30 bg-primary/10 px-3 py-1 text-primary"><Sparkles className="size-3.5" /> {stats.products}+ modelos prontos para imprimir</span>
            <h1 className="text-4xl font-extrabold leading-[1.05] tracking-tight sm:text-5xl lg:text-6xl">
              Transforme suas <span className="text-gradient">ideias</span> em realidade
            </h1>
            <p className="mt-5 max-w-xl text-lg text-muted">
              Arquivos STL, 3MF e OBJ testados por criadores brasileiros. Compre com PIX ou cartão e baixe na hora para imprimir na sua impressora 3D.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/modelos" className="btn-primary btn-lg">Explorar modelos <ArrowRight className="size-5" /></Link>
              <Link href="/modelos?preco=gratis" className="btn-outline btn-lg"><Download className="size-5" /> Baixar grátis</Link>
            </div>
            <dl className="mt-10 grid max-w-md grid-cols-3 gap-6">
              {[
                [compactNumber(stats.products), "modelos"],
                [compactNumber(stats.downloads), "downloads"],
                [String(stats.free), "gratuitos"],
              ].map(([v, l]) => (
                <div key={l}><dt className="sr-only">{l}</dt><dd className="text-2xl font-bold">{v}</dd><p className="text-sm text-subtle">{l}</p></div>
              ))}
            </dl>
          </div>
          <div className="relative aspect-square w-full max-w-[560px] justify-self-center lg:justify-self-end">
            <div className="absolute inset-6 rounded-full border border-primary/20" />
            <div className="absolute inset-16 rounded-full border border-accent/10" />
            <div className="glow absolute inset-0 overflow-hidden rounded-[2rem] border border-line bg-surface/40">
              <HeroViewer url="/demo/models/no-infinito.stl" />
            </div>
            <div className="absolute -bottom-4 left-6 rounded-2xl border border-line-strong bg-surface-2/90 px-4 py-3 text-sm shadow-xl backdrop-blur animate-float">
              <p className="font-semibold">Escultura Nó Infinito</p>
              <p className="text-xs text-muted">Arraste para girar · prévia 3D</p>
            </div>
          </div>
        </div>
      </section>

      <div className="container-x space-y-20 pt-16">
        {/* ====================== CATEGORIAS ====================== */}
        <section>
          <SectionHeader eyebrow="Navegue por tema" title="Categorias em destaque" href="/categorias" linkLabel="Todas as categorias" />
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {featuredCats.map((c) => (
              <Link key={c.slug} href={`/categorias/${c.slug}`} className="card card-hover group flex items-center gap-3 p-4">
                <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-primary/20 to-accent/10 text-primary transition group-hover:from-primary group-hover:to-accent group-hover:text-white">
                  <CategoryIcon name={c.icon} className="size-5" />
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-sm font-semibold">{c.name}</span>
                  <span className="text-xs text-subtle">{c.count} modelos</span>
                </span>
              </Link>
            ))}
          </div>
        </section>

        {/* ====================== MAIS VENDIDOS ====================== */}
        <section>
          <SectionHeader eyebrow="Os favoritos da comunidade" title="Mais vendidos" href="/modelos?ordem=mais-vendidos" />
          <ProductGrid items={best.items} favorites={favs} />
        </section>

        {/* ====================== BANNER CUPOM ====================== */}
        <section className="relative overflow-hidden rounded-3xl border border-primary/30 bg-gradient-to-r from-primary/25 via-electric/15 to-accent/20 p-8 sm:p-12">
          <div className="bg-grid absolute inset-0 opacity-50" />
          <div className="relative flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
            <div>
              <p className="flex items-center gap-2 text-sm font-semibold text-accent"><BadgePercent className="size-4" /> Primeira compra</p>
              <h3 className="mt-2 text-2xl font-bold sm:text-3xl">10% OFF com o cupom <span className="rounded-lg border border-dashed border-white/40 px-2 font-mono">BEMVINDO10</span></h3>
              <p className="mt-2 text-muted">Válido para qualquer modelo pago. Aplique no carrinho.</p>
            </div>
            <Link href="/modelos" className="btn-primary btn-lg shrink-0">Aproveitar agora</Link>
          </div>
        </section>

        {/* ====================== LANÇAMENTOS ====================== */}
        <section>
          <SectionHeader eyebrow="Acabaram de chegar" title="Lançamentos" href="/modelos?ordem=recentes" />
          <ProductGrid items={recent.items} favorites={favs} />
        </section>

        {/* ====================== GRATUITOS ====================== */}
        <section>
          <SectionHeader eyebrow="Sem custo" title="Modelos gratuitos" href="/modelos?preco=gratis" linkLabel="Ver gratuitos" />
          <ProductGrid items={free.items} favorites={favs} />
        </section>

        {/* ====================== CRIADORES ====================== */}
        <section>
          <SectionHeader eyebrow="Quem faz acontecer" title="Criadores populares" href="/criadores" linkLabel="Ver criadores" />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {creators.map((c) => (
              <Link key={c.id} href={`/criadores/${c.slug}`} className="card card-hover p-5 text-center">
                <div className="mx-auto grid size-16 place-items-center rounded-full text-xl font-bold text-white ring-4 ring-surface-3" style={{ background: `linear-gradient(135deg, ${c.avatarColor}, #0e0e19)` }}>
                  {c.name.split(" ").map((w) => w[0]).slice(0, 2).join("")}
                </div>
                <p className="mt-3 font-semibold">{c.name}</p>
                <p className="text-xs text-subtle">{c.location}</p>
                <div className="mt-4 grid grid-cols-3 gap-2 border-t border-line pt-4 text-xs text-muted">
                  <div><p className="text-base font-bold text-fg">{c.productsCount}</p>modelos</div>
                  <div><p className="text-base font-bold text-fg">{compactNumber(c.sales)}</p>vendas</div>
                  <div><p className="text-base font-bold text-fg">{Number(c.rating).toFixed(1)}</p>nota</div>
                </div>
              </Link>
            ))}
          </div>
        </section>

        {/* ====================== AVALIAÇÕES ====================== */}
        {testimonials.length > 0 && (
          <section>
            <SectionHeader eyebrow="Depoimentos reais de compradores" title="O que dizem nossos clientes" />
            <div className="grid gap-4 md:grid-cols-3">
              {testimonials.map((t) => (
                <figure key={t.id} className="card relative p-6">
                  <Quote className="absolute right-5 top-5 size-8 text-primary/20" />
                  <Stars value={t.rating} />
                  <blockquote className="mt-3 text-sm leading-relaxed text-muted">“{t.comment}”</blockquote>
                  <figcaption className="mt-4 flex items-center gap-3 border-t border-line pt-4">
                    <span className="grid size-9 place-items-center rounded-full bg-surface-3 text-xs font-bold">{t.userName.split(" ").map((w) => w[0]).slice(0, 2).join("")}</span>
                    <span className="text-sm">
                      <span className="block font-semibold">{t.userName}</span>
                      <Link href={`/modelo/${t.productSlug}`} className="text-xs text-accent hover:underline">comprou {t.productTitle}</Link>
                    </span>
                  </figcaption>
                </figure>
              ))}
            </div>
          </section>
        )}

        {/* ====================== NEWSLETTER ====================== */}
        <section className="card relative overflow-hidden p-8 sm:p-12">
          <div className="absolute -right-20 -top-20 size-72 rounded-full bg-primary/20 blur-3xl" />
          <div className="relative grid items-center gap-8 lg:grid-cols-2">
            <div>
              <p className="flex items-center gap-2 text-sm font-semibold text-accent"><Users className="size-4" /> {compactNumber(stats.makers)} makers na comunidade</p>
              <h3 className="mt-2 text-2xl font-bold sm:text-3xl">Receba lançamentos e cupons exclusivos</h3>
              <p className="mt-2 text-muted">Um e-mail por semana com os melhores modelos, dicas de impressão e promoções. Sem spam.</p>
            </div>
            <NewsletterForm />
          </div>
        </section>
      </div>
    </>
  );
}
