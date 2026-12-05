import Link from "next/link";
import { desc, ilike, or, sql } from "drizzle-orm";
import { Search } from "lucide-react";
import { db } from "@/db";
import { users } from "@/db/schema";
import { formatDate, formatPrice } from "@/lib/utils";
import { Pagination } from "@/components/ui/pagination";

export const metadata = { title: "Usuários" };
const PER = 30;

export default async function AdminUsers({ searchParams }: { searchParams: Promise<{ q?: string; pagina?: string }> }) {
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.pagina) || 1);
  const cond = sp.q ? or(ilike(users.name, `%${sp.q}%`), ilike(users.email, `%${sp.q}%`)) : undefined;
  const [rows, [{ total }]] = await Promise.all([
    db.select({
      id: users.id, name: users.name, email: users.email, role: users.role, blocked: users.blocked, createdAt: users.createdAt,
      orders: sql<number>`(select count(*)::int from orders o where o.user_id = "users"."id" and o.status = 'paid')`,
      spent: sql<number>`(select coalesce(sum(total_cents),0)::int from orders o where o.user_id = "users"."id" and o.status = 'paid')`,
    }).from(users).where(cond).orderBy(desc(users.createdAt)).limit(PER).offset((page - 1) * PER),
    db.select({ total: sql<number>`count(*)::int` }).from(users).where(cond),
  ]);
  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold">Usuários <span className="text-base font-normal text-subtle">({total})</span></h1>
      <form className="flex gap-2"><div className="relative flex-1"><Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-subtle" /><input name="q" defaultValue={sp.q} placeholder="Nome ou e-mail" className="input pl-9" /></div><button className="btn-outline">Buscar</button></form>
      <div className="card overflow-x-auto">
        <table className="w-full min-w-[700px] text-sm">
          <thead className="border-b border-line text-left text-xs text-subtle"><tr><th className="p-3 font-medium">Usuário</th><th className="p-3 font-medium">Perfil</th><th className="p-3 font-medium">Compras</th><th className="p-3 font-medium">Total gasto</th><th className="p-3 font-medium">Cadastro</th><th className="p-3" /></tr></thead>
          <tbody>
            {rows.map((u) => (
              <tr key={u.id} className="border-b border-line last:border-0 hover:bg-surface-2/50">
                <td className="p-3"><p className="font-medium">{u.name}</p><p className="text-xs text-subtle">{u.email}</p></td>
                <td className="p-3"><span className={`badge ${u.role === "admin" ? "bg-primary/20 text-violet-200" : "bg-surface-3 text-muted"}`}>{u.role === "admin" ? "Admin" : "Cliente"}</span>{u.blocked && <span className="badge ml-1 bg-danger/15 text-red-300">Bloqueado</span>}</td>
                <td className="p-3 tabular-nums">{u.orders}</td>
                <td className="p-3 tabular-nums">{formatPrice(u.spent)}</td>
                <td className="p-3 text-muted">{formatDate(u.createdAt)}</td>
                <td className="p-3 text-right"><Link href={`/admin/usuarios/${u.id}`} className="btn-ghost btn-sm">Gerenciar</Link></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Pagination page={page} pages={Math.max(1, Math.ceil(total / PER))} basePath="/admin/usuarios" params={{ q: sp.q }} />
    </div>
  );
}
