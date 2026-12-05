import Image from "next/image";
import Link from "next/link";
import { Download, ShoppingBag } from "lucide-react";
import type { ProductCardData } from "@/lib/queries";
import { compactNumber, formatPrice } from "@/lib/utils";
import { Stars } from "@/components/ui/rating";
import { FavoriteButton } from "./favorite-button";
import { AddToCartButton } from "./add-to-cart-button";

/** Card de produto usado em todas as vitrines e listagens. */
export function ProductCard({ p, favorited = false, priority = false }: { p: ProductCardData; favorited?: boolean; priority?: boolean }) {
  const free = p.priceCents === 0;
  const off = p.compareAtPriceCents && p.compareAtPriceCents > p.priceCents ? Math.round((1 - p.priceCents / p.compareAtPriceCents) * 100) : 0;
  const rating = Number(p.ratingAvg);
  return (
    <article className="card card-hover group relative flex flex-col overflow-hidden">
      <Link href={`/modelo/${p.slug}`} className="relative block aspect-[4/3] overflow-hidden bg-surface-2">
        {p.image ? (
          <Image src={p.image} alt={p.title} fill priority={priority} sizes="(max-width:640px) 100vw, (max-width:1024px) 50vw, 25vw" className="object-cover transition duration-500 group-hover:scale-105" />
        ) : (
          <div className="grid h-full place-items-center text-subtle">Sem imagem</div>
        )}
        <div className="absolute left-3 top-3 flex gap-1.5">
          {free && <span className="badge bg-success text-black">GRÁTIS</span>}
          {off > 0 && <span className="badge bg-pink-500 text-white">-{off}%</span>}
        </div>
      </Link>
      <div className="absolute right-3 top-3"><FavoriteButton productId={p.id} initial={favorited} /></div>
      <div className="flex flex-1 flex-col p-4">
        {p.categorySlug && (
          <Link href={`/categorias/${p.categorySlug}`} className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-accent/90 hover:text-accent">{p.categoryName}</Link>
        )}
        <Link href={`/modelo/${p.slug}`} className="line-clamp-2 font-semibold leading-snug transition group-hover:text-white">{p.title}</Link>
        {p.creatorName && <p className="mt-0.5 text-xs text-subtle">por {p.creatorName}</p>}
        <div className="mt-2 flex items-center gap-2 text-xs text-muted">
          <Stars value={rating} size={12} />
          <span>{rating > 0 ? rating.toFixed(1) : "—"} ({p.ratingCount})</span>
          <span className="ml-auto inline-flex items-center gap-1" title={free ? "Downloads" : "Vendas"}>
            {free ? <Download className="size-3.5" /> : <ShoppingBag className="size-3.5" />}
            {compactNumber(p.salesCount)}
          </span>
        </div>
        <div className="mt-auto flex items-end justify-between pt-4">
          <div>
            {off > 0 && <p className="text-xs text-subtle line-through">{formatPrice(p.compareAtPriceCents!)}</p>}
            <p className={`text-lg font-bold ${free ? "text-success" : ""}`}>{free ? "Gratuito" : formatPrice(p.priceCents)}</p>
          </div>
          {!free ? (
            <AddToCartButton variant="icon" item={{ id: p.id, slug: p.slug, title: p.title, priceCents: p.priceCents, image: p.image }} />
          ) : (
            <Link href={`/modelo/${p.slug}`} className="btn-sm btn-outline" aria-label={`Baixar ${p.title}`}><Download className="size-3.5" /> Baixar</Link>
          )}
        </div>
      </div>
    </article>
  );
}

export function ProductGrid({ items, favorites = [], cols = 4 }: { items: ProductCardData[]; favorites?: string[]; cols?: 3 | 4 }) {
  return (
    <div className={`grid gap-4 sm:grid-cols-2 sm:gap-5 ${cols === 4 ? "lg:grid-cols-3 xl:grid-cols-4" : "lg:grid-cols-3"}`}>
      {items.map((p, i) => <ProductCard key={p.id} p={p} favorited={favorites.includes(p.id)} priority={i < 4} />)}
    </div>
  );
}
