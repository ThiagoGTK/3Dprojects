"use client";
import Link from "next/link";
import { Heart } from "lucide-react";
import { PRODUCTS, toCard } from "@vitrine/lib/data";
import { useFavorites } from "@vitrine/lib/favorites";
import { FavGrid } from "@vitrine/components/fav-grid";

/** Lê os favoritos do navegador e mostra os cards correspondentes. */
export function FavoritesList() {
  const { ids, ready } = useFavorites();
  if (!ready) return <div className="skeleton h-64" />;
  const items = PRODUCTS.filter((p) => ids.includes(p.id)).map(toCard);
  if (!items.length)
    return (
      <div className="card flex flex-col items-center px-6 py-16 text-center">
        <Heart className="size-12 text-subtle" />
        <p className="mt-4 text-lg font-semibold">Nenhum favorito ainda</p>
        <p className="mt-1 text-sm text-muted">Toque no coração de um modelo para guardá-lo aqui.</p>
        <Link href="/modelos" className="btn-primary mt-6">Explorar modelos</Link>
      </div>
    );
  return <FavGrid items={items} />;
}
