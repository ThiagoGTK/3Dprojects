import Link from "next/link";
import { desc } from "drizzle-orm";
import { Pencil, Trash2 } from "lucide-react";
import { db } from "@/db";
import { coupons } from "@/db/schema";
import { deleteCouponAction, toggleCouponAction } from "@/app/actions/admin";
import { ActionButton } from "@/components/admin/action-button";
import { CouponForm } from "@/components/admin/entity-forms";
import { formatDate, formatPrice } from "@/lib/utils";

export const metadata = { title: "Cupons" };

export default async function AdminCoupons({ searchParams }: { searchParams: Promise<{ editar?: string }> }) {
  const { editar } = await searchParams;
  const list = await db.select().from(coupons).orderBy(desc(coupons.createdAt));
  const editing = editar ? list.find((c) => c.id === editar) : undefined;
  const now = new Date();
  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold">Cupons promocionais</h1>
      <div className="grid gap-6 xl:grid-cols-[1fr_460px]">
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[620px] text-sm">
            <thead className="border-b border-line text-left text-xs text-subtle"><tr><th className="p-3 font-medium">Código</th><th className="p-3 font-medium">Desconto</th><th className="p-3 font-medium">Regras</th><th className="p-3 font-medium">Usos</th><th className="p-3 font-medium">Status</th><th className="p-3" /></tr></thead>
            <tbody>
              {list.map((c) => {
                const expired = c.expiresAt && c.expiresAt < now;
                return (
                  <tr key={c.id} className="border-b border-line last:border-0">
                    <td className="p-3 font-mono font-semibold">{c.code}</td>
                    <td className="p-3">{c.type === "percent" ? `${c.value}%` : formatPrice(c.value)}</td>
                    <td className="p-3 text-xs text-muted">{c.minSubtotalCents > 0 && <p>Mín. {formatPrice(c.minSubtotalCents)}</p>}{c.onePerUser && <p>1x por cliente</p>}{c.expiresAt && <p>Até {formatDate(c.expiresAt)}</p>}</td>
                    <td className="p-3 tabular-nums">{c.usedCount}{c.maxUses ? ` / ${c.maxUses}` : ""}</td>
                    <td className="p-3">
                      <ActionButton action={toggleCouponAction.bind(null, c.id, !c.active)} className={`badge cursor-pointer ${expired ? "bg-surface-3 text-muted" : c.active ? "bg-success/15 text-green-300" : "bg-surface-3 text-muted"}`} title="Clique para ativar/desativar">
                        {expired ? "Expirado" : c.active ? "Ativo" : "Inativo"}
                      </ActionButton>
                    </td>
                    <td className="p-3 text-right">
                      <Link href={`/admin/cupons?editar=${c.id}`} className="btn-ghost btn-sm"><Pencil className="size-3.5" /></Link>
                      <ActionButton action={deleteCouponAction.bind(null, c.id)} confirm={`Excluir o cupom ${c.code}?`} className="btn-ghost btn-sm text-red-300"><Trash2 className="size-3.5" /></ActionButton>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <CouponForm c={editing} basePath="/admin/cupons" />
      </div>
    </div>
  );
}
