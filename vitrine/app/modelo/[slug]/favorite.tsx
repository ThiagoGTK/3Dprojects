"use client";
/** Botão "Favoritar" da página do produto, já iniciando com o estado salvo no navegador. */
import { FavoriteButton } from "@/components/product/favorite-button";
import { useFavorites } from "@vitrine/lib/favorites";

export function LocalFavoriteButton({ productId }: { productId: string }) {
  const { ids, ready } = useFavorites();
  return <FavoriteButton key={ready ? "fav" : "init"} productId={productId} initial={ids.includes(productId)} withLabel className="w-full" />;
}
