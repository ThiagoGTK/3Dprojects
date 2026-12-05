/** /conta/favoritos — na vitrine, lista os favoritos salvos neste navegador. */
import type { Metadata } from "next";
import { FavoritesList } from "./list";

export const metadata: Metadata = { title: "Favoritos", robots: { index: false } };

export default function FavoritesPage() {
  return (
    <div className="container-x py-10">
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">Sua lista</p>
      <h1 className="mt-1 text-3xl font-bold tracking-tight sm:text-4xl">Favoritos</h1>
      <p className="mt-2 text-sm text-muted">Na vitrine, os favoritos ficam salvos só neste navegador. Na versão completa, ficam na sua conta.</p>
      <div className="mt-8"><FavoritesList /></div>
    </div>
  );
}
