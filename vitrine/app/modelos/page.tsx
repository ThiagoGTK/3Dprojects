/** /modelos — catálogo completo. Os filtros ficam na URL e são aplicados no navegador. */
import type { Metadata } from "next";
import { Suspense } from "react";
import { CatalogClient, CatalogSkeleton } from "@vitrine/components/catalog-client";
import { CatalogTitle } from "./title";

export const metadata: Metadata = { title: "Explorar modelos 3D", description: "Arquivos STL, 3MF e OBJ para impressão 3D: filtre por categoria, preço, avaliação e mais vendidos." };

export default function ModelsPage() {
  return (
    <div className="container-x py-10">
      <header className="mb-8">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">Catálogo</p>
        <Suspense fallback={<h1 className="mt-1 text-3xl font-bold tracking-tight sm:text-4xl">Explorar modelos</h1>}><CatalogTitle /></Suspense>
      </header>
      <Suspense fallback={<CatalogSkeleton />}><CatalogClient /></Suspense>
    </div>
  );
}
