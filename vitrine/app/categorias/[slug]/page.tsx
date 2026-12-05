/** /categorias/[slug] — uma página HTML gerada para cada categoria no build. */
import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronRight } from "lucide-react";
import { CategoryIcon } from "@/components/ui/category-icon";
import { CATEGORIES, getCategoryBySlug } from "@vitrine/lib/data";
import { CatalogClient, CatalogSkeleton } from "@vitrine/components/catalog-client";

type Props = { params: Promise<{ slug: string }> };

/** Lista de páginas a gerar (site estático não cria páginas sob demanda). */
export const generateStaticParams = () => CATEGORIES.map((c) => ({ slug: c.slug }));
export const dynamicParams = false;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const c = getCategoryBySlug((await params).slug);
  return c ? { title: `${c.name} — modelos 3D para imprimir`, description: c.description ?? undefined } : { title: "Categoria não encontrada" };
}

export default async function CategoryPage({ params }: Props) {
  const c = getCategoryBySlug((await params).slug);
  if (!c) notFound();
  return (
    <div className="container-x py-10">
      <nav className="mb-4 flex items-center gap-1 text-sm text-subtle" aria-label="Trilha">
        <Link href="/" className="hover:text-fg">Início</Link><ChevronRight className="size-4" />
        <Link href="/categorias" className="hover:text-fg">Categorias</Link><ChevronRight className="size-4" />
        <span className="text-muted">{c.name}</span>
      </nav>
      <header className="mb-8 flex items-center gap-4">
        <span className="grid size-14 place-items-center rounded-2xl bg-gradient-to-br from-primary to-accent text-white"><CategoryIcon name={c.icon} className="size-7" /></span>
        <div>
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">{c.name}</h1>
          {c.description && <p className="mt-1 text-muted">{c.description}</p>}
        </div>
      </header>
      <Suspense fallback={<CatalogSkeleton />}><CatalogClient fixed={{ category: c.slug }} showCategories={false} /></Suspense>
    </div>
  );
}
