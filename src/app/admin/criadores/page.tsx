import Link from "next/link";
import { eq } from "drizzle-orm";
import { Pencil, Trash2 } from "lucide-react";
import { db } from "@/db";
import { creators } from "@/db/schema";
import { getPopularCreators } from "@/lib/queries";
import { deleteCreatorAction } from "@/app/actions/admin";
import { ActionButton } from "@/components/admin/action-button";
import { CreatorForm } from "@/components/admin/entity-forms";

export const metadata = { title: "Criadores" };

export default async function AdminCreators({ searchParams }: { searchParams: Promise<{ editar?: string }> }) {
  const { editar } = await searchParams;
  const list = await getPopularCreators(500);
  const editing = editar ? (await db.select().from(creators).where(eq(creators.id, editar)))[0] : undefined;
  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold">Criadores</h1>
      <div className="grid gap-6 xl:grid-cols-[1fr_420px]">
        <div className="card divide-y divide-line">
          {list.map((c) => (
            <div key={c.id} className="flex items-center gap-3 p-3">
              <span className="grid size-9 place-items-center rounded-full text-xs font-bold text-white" style={{ background: c.avatarColor }}>{c.name.split(" ").map((w) => w[0]).slice(0, 2).join("")}</span>
              <div className="flex-1"><p className="font-medium">{c.name}</p><p className="text-xs text-subtle">{c.location} · {c.productsCount} produtos · {c.sales} vendas</p></div>
              <Link href={`/criadores/${c.slug}`} className="btn-ghost btn-sm">Ver</Link>
              <Link href={`/admin/criadores?editar=${c.id}`} className="btn-ghost btn-sm"><Pencil className="size-3.5" /></Link>
              <ActionButton action={deleteCreatorAction.bind(null, c.id)} confirm={`Excluir "${c.name}"?`} className="btn-ghost btn-sm text-red-300"><Trash2 className="size-3.5" /></ActionButton>
            </div>
          ))}
        </div>
        <CreatorForm c={editing} basePath="/admin/criadores" />
      </div>
    </div>
  );
}
