import Link from "next/link";
import { notFound } from "next/navigation";
import { asc, desc, eq } from "drizzle-orm";
import { Trash2 } from "lucide-react";
import { db } from "@/db";
import { entitlements, orders, products, users } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";
import { revokeEntitlementAction, setUserBlockedAction, setUserRoleAction } from "@/app/actions/admin";
import { ActionButton } from "@/components/admin/action-button";
import { GrantForm } from "@/components/admin/entity-forms";
import { StatusBadge } from "@/components/ui/status-badge";
import { formatDate, formatDateTime, formatPrice } from "@/lib/utils";

export const metadata = { title: "Usuário" };

export default async function AdminUserDetail({ params }: { params: Promise<{ id: string }> }) {
  const me = await requireAdmin();
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const [u] = await db.select().from(users).where(eq(users.id, id));
  if (!u) notFound();
  const [ords, ents, allProducts] = await Promise.all([
    db.select().from(orders).where(eq(orders.userId, id)).orderBy(desc(orders.createdAt)),
    db.query.entitlements.findMany({ where: eq(entitlements.userId, id), with: { product: { columns: { title: true, slug: true } } }, orderBy: [desc(entitlements.createdAt)] }),
    db.select({ id: products.id, title: products.title }).from(products).orderBy(asc(products.title)),
  ]);
  const self = u.id === me.id;
  return (
    <div className="space-y-5">
      <Link href="/admin/usuarios" className="text-sm text-muted hover:text-fg">← Usuários</Link>
      <div className="card flex flex-wrap items-center gap-4 p-5">
        <div className="flex-1">
          <h1 className="text-xl font-bold">{u.name}</h1>
          <p className="text-sm text-muted">{u.email}{u.phone && ` · ${u.phone}`} · desde {formatDate(u.createdAt)}</p>
        </div>
        {!self ? (
          <div className="flex flex-wrap gap-2">
            <ActionButton action={setUserRoleAction.bind(null, u.id, u.role === "admin" ? "customer" : "admin")} confirm={u.role === "admin" ? "Remover acesso de administrador?" : "Tornar este usuário ADMINISTRADOR?"} className="btn-outline btn-sm">{u.role === "admin" ? "Remover admin" : "Tornar admin"}</ActionButton>
            <ActionButton action={setUserBlockedAction.bind(null, u.id, !u.blocked)} confirm={u.blocked ? "Desbloquear usuário?" : "Bloquear usuário? Ele será desconectado e não poderá entrar."} className={u.blocked ? "btn-outline btn-sm" : "btn-danger btn-sm"}>{u.blocked ? "Desbloquear" : "Bloquear"}</ActionButton>
          </div>
        ) : <span className="text-xs text-subtle">Esta é a sua conta</span>}
      </div>
      <div className="grid gap-6 xl:grid-cols-2">
        <section className="card p-5">
          <h2 className="mb-3 font-semibold">Pedidos ({ords.length})</h2>
          <ul className="divide-y divide-line text-sm">
            {ords.map((o) => <li key={o.id} className="flex items-center justify-between gap-3 py-2"><Link href={`/admin/pedidos/${o.id}`} className="text-accent hover:underline">#{o.number}</Link><span className="text-muted">{formatDateTime(o.createdAt)}</span><StatusBadge status={o.status} /><span className="tabular-nums">{formatPrice(o.totalCents)}</span></li>)}
            {ords.length === 0 && <li className="py-2 text-muted">Nenhum pedido.</li>}
          </ul>
        </section>
        <div className="space-y-6">
          <section className="card p-5">
            <h2 className="mb-3 font-semibold">Biblioteca ({ents.length})</h2>
            <ul className="divide-y divide-line text-sm">
              {ents.map((e) => (
                <li key={e.id} className="flex items-center gap-3 py-2">
                  <Link href={`/modelo/${e.product.slug}`} className="flex-1 hover:text-accent">{e.product.title}</Link>
                  <span className="text-xs text-subtle">{e.source === "purchase" ? "compra" : e.source === "free" ? "grátis" : "admin"}</span>
                  <ActionButton action={revokeEntitlementAction.bind(null, e.id, u.id)} confirm="Remover o acesso a este produto?" className="btn-ghost btn-sm text-red-300"><Trash2 className="size-3.5" /></ActionButton>
                </li>
              ))}
            </ul>
          </section>
          <GrantForm userId={u.id} products={allProducts} />
        </div>
      </div>
    </div>
  );
}
