/** /categorias — lista de todas as categorias. */
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { getCategories } from "@/lib/queries";
import { CategoryIcon } from "@/components/ui/category-icon";

export const metadata: Metadata = { title: "Categorias de modelos 3D", description: "Navegue pelos modelos 3D por categoria: colecionáveis, anime, decoração, organizadores, RPG e muito mais." };
export const dynamic = "force-dynamic";

export default async function CategoriesPage() {
  const cats = await getCategories();
  return (
    <div className="container-x py-10">
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">Navegue por tema</p>
      <h1 className="mt-1 text-3xl font-bold tracking-tight sm:text-4xl">Categorias</h1>
      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {cats.map((c) => (
          <Link key={c.slug} href={`/categorias/${c.slug}`} className="card card-hover group flex items-start gap-4 p-6">
            <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-primary/20 to-accent/10 text-primary transition group-hover:from-primary group-hover:to-accent group-hover:text-white">
              <CategoryIcon name={c.icon} className="size-6" />
            </span>
            <span className="flex-1">
              <span className="flex items-center justify-between font-semibold">{c.name}<ArrowRight className="size-4 text-subtle transition group-hover:translate-x-1 group-hover:text-fg" /></span>
              <span className="mt-1 block text-sm text-muted">{c.description}</span>
              <span className="mt-3 block text-xs text-subtle">{c.count} modelos</span>
            </span>
          </Link>
        ))}
      </div>
    </div>
  );
}
