"use client";
/**
 * Grade de produtos que marca os favoritos salvos no navegador.
 * A `key` muda quando os favoritos carregam, para os corações iniciarem no estado certo.
 */
import { ProductGrid } from "@/components/product/product-card";
import type { ProductCardData } from "@vitrine/lib/data";
import { useFavorites } from "@vitrine/lib/favorites";

export function FavGrid({ items, cols }: { items: ProductCardData[]; cols?: 3 | 4 }) {
  const { ids, ready } = useFavorites();
  return <ProductGrid key={ready ? "fav" : "init"} items={items} favorites={ids} cols={cols} />;
}
