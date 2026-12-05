/** /categorias/[slug] — página da categoria com filtros próprios. */
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronRight } from "lucide-react";
import { getCategoryBySlug } from "@/lib/queries";
import { CatalogView, type SearchParams } from "@/components/catalog/catalog-view";
import { CategoryIcon } from "@/components/ui/category-icon";

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<SearchParams> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const c = await getCategoryBySlug((await params).slug);
  if (!c) return { title: "Categoria não encontrada" };
  return { title: `${c.name} — modelos 3D para imprimir`, description: c.description ?? undefined, alternates: { canonical: `/categorias/${c.slug}` } };
}

export default async function CategoryPage({ params, searchParams }: Props) {
  const c = await getCategoryBySlug((await params).slug);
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
      <CatalogView searchParams={await searchParams} basePath={`/categorias/${c.slug}`} fixed={{ category: c.slug }} showCategories={false} />
    </div>
  );
}
