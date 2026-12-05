/** /admin/pedidos — todos os pedidos com filtro por status e busca por cliente/número. */
import Link from "next/link";
import { and, desc, eq, ilike, or, sql, type SQL } from "drizzle-orm";
import { Search } from "lucide-react";
import { db } from "@/db";
import { orders, users } from "@/db/schema";
import { ORDER_STATUS_LABEL, formatDateTime, formatPrice } from "@/lib/utils";
import { StatusBadge } from "@/components/ui/status-badge";
import { Pagination } from "@/components/ui/pagination";

export const metadata = { title: "Pedidos" };
const PER = 30;

export default async function AdminOrders({ searchParams }: { searchParams: Promise<{ status?: string; q?: string; pagina?: string }> }) {
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.pagina) || 1);
  const where: SQL[] = [];
  if (sp.status && sp.status in ORDER_STATUS_LABEL) where.push(eq(orders.status, sp.status as "paid"));
  if (sp.q) {
    const n = Number(sp.q.replace("#", ""));
    where.push(or(ilike(users.name, `%${sp.q}%`), ilike(users.email, `%${sp.q}%`), ...(Number.isInteger(n) && n > 0 ? [eq(orders.number, n)] : []))!);
  }
  const cond = where.length ? and(...where) : undefined;
  const [rows, [{ total }]] = await Promise.all([
    db.select({ id: orders.id, number: orders.number, status: orders.status, totalCents: orders.totalCents, createdAt: orders.createdAt, method: orders.paymentMethod, provider: orders.paymentProvider, name: users.name, email: users.email, items: sql<number>`(select count(*)::int from order_items oi where oi.order_id = "orders"."id")` })
      .from(orders).innerJoin(users, eq(users.id, orders.userId)).where(cond).orderBy(desc(orders.createdAt)).limit(PER).offset((page - 1) * PER),
    db.select({ total: sql<number>`count(*)::int` }).from(orders).innerJoin(users, eq(users.id, orders.userId)).where(cond),
  ]);
  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold">Pedidos <span className="text-base font-normal text-subtle">({total})</span></h1>
      <form className="flex flex-wrap gap-2">
        <div className="relative min-w-60 flex-1"><Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-subtle" /><input name="q" defaultValue={sp.q} placeholder="Nº do pedido, nome ou e-mail" className="input pl-9" /></div>
        <select name="status" defaultValue={sp.status ?? ""} className="input w-auto"><option value="">Todos os status</option>{Object.entries(ORDER_STATUS_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
        <button className="btn-outline">Filtrar</button>
      </form>
      <div className="card overflow-x-auto">
        <table className="w-full min-w-[760px] text-sm">
          <thead className="border-b border-line text-left text-xs text-subtle"><tr><th className="p-3 font-medium">Pedido</th><th className="p-3 font-medium">Cliente</th><th className="p-3 font-medium">Itens</th><th className="p-3 font-medium">Pagamento</th><th className="p-3 font-medium">Data</th><th className="p-3 font-medium">Status</th><th className="p-3 text-right font-medium">Total</th></tr></thead>
          <tbody>
            {rows.map((o) => (
              <tr key={o.id} className="border-b border-line last:border-0 hover:bg-surface-2/50">
                <td className="p-3"><Link href={`/admin/pedidos/${o.id}`} className="font-medium text-accent hover:underline">#{o.number}</Link></td>
                <td className="p-3"><p>{o.name}</p><p className="text-xs text-subtle">{o.email}</p></td>
                <td className="p-3">{o.items}</td>
                <td className="p-3 text-muted">{o.method ?? o.provider ?? "—"}</td>
                <td className="p-3 text-muted">{formatDateTime(o.createdAt)}</td>
                <td className="p-3"><StatusBadge status={o.status} /></td>
                <td className="p-3 text-right tabular-nums">{formatPrice(o.totalCents)}</td>
              </tr>
            ))}
            {rows.length === 0 && <tr><td colSpan={7} className="p-10 text-center text-muted">Nenhum pedido encontrado.</td></tr>}
          </tbody>
        </table>
      </div>
      <Pagination page={page} pages={Math.max(1, Math.ceil(total / PER))} basePath="/admin/pedidos" params={{ status: sp.status, q: sp.q }} />
    </div>
  );
}
