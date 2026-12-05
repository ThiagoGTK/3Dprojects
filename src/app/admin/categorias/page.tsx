import Link from "next/link";
import { asc, eq } from "drizzle-orm";
import { Pencil, Trash2 } from "lucide-react";
import { db } from "@/db";
import { categories } from "@/db/schema";
import { getCategories } from "@/lib/queries";
import { deleteCategoryAction } from "@/app/actions/admin";
import { ActionButton } from "@/components/admin/action-button";
import { CategoryForm } from "@/components/admin/entity-forms";
import { CategoryIcon } from "@/components/ui/category-icon";

export const metadata = { title: "Categorias" };

export default async function AdminCategories({ searchParams }: { searchParams: Promise<{ editar?: string }> }) {
  const { editar } = await searchParams;
  const list = await getCategories();
  const editing = editar ? (await db.select().from(categories).where(eq(categories.id, editar)).orderBy(asc(categories.position)))[0] : undefined;
  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold">Categorias</h1>
      <div className="grid gap-6 xl:grid-cols-[1fr_420px]">
        <div className="card divide-y divide-line">
          {list.map((c) => (
            <div key={c.id} className="flex items-center gap-3 p-3">
              <span className="grid size-9 place-items-center rounded-lg bg-primary/15 text-primary"><CategoryIcon name={c.icon} className="size-4" /></span>
              <div className="flex-1"><p className="font-medium">{c.name} {c.featured && <span className="badge ml-1 bg-accent/15 text-accent">destaque</span>}</p><p className="text-xs text-subtle">/{c.slug} · {c.count} produtos · ordem {c.position}</p></div>
              <Link href={`/admin/categorias?editar=${c.id}`} className="btn-ghost btn-sm"><Pencil className="size-3.5" /></Link>
              <ActionButton action={deleteCategoryAction.bind(null, c.id)} confirm={`Excluir "${c.name}"? Os produtos ficarão sem categoria.`} className="btn-ghost btn-sm text-red-300"><Trash2 className="size-3.5" /></ActionButton>
            </div>
          ))}
        </div>
        <CategoryForm c={editing} basePath="/admin/categorias" />
      </div>
    </div>
  );
}
