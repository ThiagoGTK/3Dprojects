"use client";
import { useSearchParams } from "next/navigation";

/** Título que muda conforme a busca/filtro (lido da URL no navegador). */
export function CatalogTitle() {
  const sp = useSearchParams();
  const title = sp.get("q") ? "Resultados da busca" : sp.get("preco") === "gratis" ? "Modelos gratuitos" : "Explorar modelos";
  return <h1 className="mt-1 text-3xl font-bold tracking-tight sm:text-4xl">{title}</h1>;
}
