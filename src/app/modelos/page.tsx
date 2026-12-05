/** /modelos — catálogo completo com busca, filtros e ordenação. */
import type { Metadata } from "next";
import { CatalogView, type SearchParams } from "@/components/catalog/catalog-view";

export async function generateMetadata({ searchParams }: { searchParams: Promise<SearchParams> }): Promise<Metadata> {
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q : undefined;
  return {
    title: q ? `Resultados para “${q}”` : sp.preco === "gratis" ? "Modelos 3D gratuitos" : "Explorar modelos 3D",
    description: "Encontre arquivos STL, 3MF e OBJ para impressão 3D. Filtre por categoria, preço, avaliação e mais vendidos.",
    alternates: { canonical: "/modelos" },
  };
}

export default async function ModelsPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const sp = await searchParams;
  const title = sp.q ? "Resultados da busca" : sp.preco === "gratis" ? "Modelos gratuitos" : "Explorar modelos";
  return (
    <div className="container-x py-10">
      <header className="mb-8">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">Catálogo</p>
        <h1 className="mt-1 text-3xl font-bold tracking-tight sm:text-4xl">{title}</h1>
      </header>
      <CatalogView searchParams={sp} basePath="/modelos" />
    </div>
  );
}
