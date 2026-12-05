/** /admin — dashboard com indicadores, gráficos de vendas/faturamento e mais vendidos. */
import Link from "next/link";
import { desc } from "drizzle-orm";
import { AlertCircle, ArrowDownRight, ArrowUpRight, DollarSign, Receipt, ShoppingBag, UserPlus } from "lucide-react";
import { db } from "@/db";
import { orders } from "@/db/schema";
import { getDailySeries, getKpis, getPaymentMethodSplit, getTopProducts } from "@/lib/admin-queries";
import { formatDateTime, formatPrice } from "@/lib/utils";
import { OrdersChart, RevenueChart } from "@/components/admin/charts";
import { StatusBadge } from "@/components/ui/status-badge";

const PERIODS = [7, 30, 90] as const;
const METHOD: Record<string, string> = { pix: "PIX", credit_card: "Cartão de crédito", manual: "Manual", gratuito: "Gratuito" };

export default async function AdminDashboard({ searchParams }: { searchParams: Promise<{ periodo?: string }> }) {
  const p = Number((await searchParams).periodo);
  const days = PERIODS.includes(p as 7) ? p : 30;
  const [kpi, series, top, methods, recent] = await Promise.all([
    getKpis(days),
    getDailySeries(days),
    getTopProducts(days),
    getPaymentMethodSplit(days),
    db.query.orders.findMany({ orderBy: [desc(orders.createdAt)], limit: 8, with: { user: { columns: { name: true, email: true } } } }),
  ]);
  const maxUnits = Math.max(1, ...top.map((t) => t.units));
  const totalMethods = methods.reduce((t, m) => t + m.n, 0) || 1;

  const Delta = ({ v }: { v: number | null }) =>
    v == null ? <span className="text-xs text-subtle">sem base anterior</span> : (
      <span className={`inline-flex items-center gap-0.5 text-xs font-medium ${v >= 0 ? "text-green-300" : "text-red-300"}`}>
        {v >= 0 ? <ArrowUpRight className="size-3.5" /> : <ArrowDownRight className="size-3.5" />}{Math.abs(v).toFixed(0)}% vs. período anterior
      </span>
    );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Dashboard</h1>
        {/* Filtro de período (único controle, acima dos gráficos) */}
        <div className="flex rounded-xl border border-line bg-surface p-1" role="tablist" aria-label="Período">
          {PERIODS.map((d) => (
            <Link key={d} href={`/admin?periodo=${d}`} role="tab" aria-selected={d === days} className={`rounded-lg px-3 py-1.5 text-sm font-medium transition ${d === days ? "bg-primary text-white" : "text-muted hover:text-fg"}`}>{d} dias</Link>
          ))}
        </div>
      </div>

      {kpi.pending > 0 && (
        <Link href="/admin/pedidos?status=pending" className="flex items-center gap-2 rounded-xl border border-warning/30 bg-warning/10 px-4 py-3 text-sm text-amber-200 hover:bg-warning/15">
          <AlertCircle className="size-4" /> {kpi.pending} pedido(s) aguardando pagamento
        </Link>
      )}

      {/* Indicadores principais */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { icon: DollarSign, label: "Faturamento", value: formatPrice(kpi.revenue), extra: <Delta v={kpi.revenueDelta} /> },
          { icon: ShoppingBag, label: "Pedidos pagos", value: String(kpi.orders), extra: <Delta v={kpi.ordersDelta} /> },
          { icon: Receipt, label: "Ticket médio", value: formatPrice(kpi.ticket), extra: <span className="text-xs text-subtle">por pedido pago</span> },
          { icon: UserPlus, label: "Novos clientes", value: String(kpi.newCustomers), extra: <span className="text-xs text-subtle">Faturamento total: {formatPrice(kpi.totalRevenue)}</span> },
        ].map(({ icon: Icon, label, value, extra }) => (
          <div key={label} className="card p-5">
            <div className="flex items-center justify-between"><p className="text-sm text-muted">{label}</p><Icon className="size-4 text-subtle" /></div>
            <p className="mt-2 text-2xl font-bold">{value}</p>
            <div className="mt-1">{extra}</div>
          </div>
        ))}
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        <section className="card p-5 xl:col-span-2">
          <h2 className="font-semibold">Faturamento diário</h2>
          <p className="mb-4 text-xs text-subtle">Pedidos pagos, em reais · últimos {days} dias</p>
          <RevenueChart data={series} />
        </section>
        <section className="card p-5">
          <h2 className="font-semibold">Formas de pagamento</h2>
          <p className="mb-4 text-xs text-subtle">Pedidos pagos no período</p>
          <ul className="space-y-4">
            {methods.map((m) => (
              <li key={m.method ?? "?"}>
                <div className="mb-1 flex justify-between text-sm"><span>{METHOD[m.method ?? ""] ?? m.method ?? "—"}</span><span className="text-muted">{m.n} · {formatPrice(m.revenue)}</span></div>
                <div className="h-2 overflow-hidden rounded-full bg-surface-3"><div className="h-full rounded-full bg-primary" style={{ width: `${(m.n / totalMethods) * 100}%` }} /></div>
              </li>
            ))}
            {methods.length === 0 && <li className="text-sm text-muted">Sem pedidos pagos no período.</li>}
          </ul>
        </section>
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <section className="card p-5">
          <h2 className="font-semibold">Pedidos por dia</h2>
          <p className="mb-4 text-xs text-subtle">Quantidade de pedidos pagos</p>
          <OrdersChart data={series} />
        </section>
        <section className="card p-5">
          <div className="mb-4 flex items-center justify-between"><h2 className="font-semibold">Mais vendidos no período</h2><Link href="/admin/produtos?ordem=vendas" className="text-xs text-accent hover:underline">Ver todos</Link></div>
          <table className="w-full text-sm">
            <thead className="text-left text-xs text-subtle"><tr><th className="pb-2 font-medium">Produto</th><th className="pb-2 text-right font-medium">Vendas</th><th className="pb-2 text-right font-medium">Receita</th></tr></thead>
            <tbody>
              {top.map((t) => (
                <tr key={t.id} className="border-t border-line">
                  <td className="py-2 pr-3">
                    <Link href={`/admin/produtos/${t.id}`} className="hover:text-accent">{t.title}</Link>
                    <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-surface-3"><div className="h-full rounded-full bg-accent/70" style={{ width: `${(t.units / maxUnits) * 100}%` }} /></div>
                  </td>
                  <td className="py-2 text-right tabular-nums">{t.units}</td>
                  <td className="py-2 text-right tabular-nums text-muted">{formatPrice(t.revenue)}</td>
                </tr>
              ))}
              {top.length === 0 && <tr><td colSpan={3} className="py-6 text-center text-muted">Sem vendas no período.</td></tr>}
            </tbody>
          </table>
        </section>
      </div>

      <section className="card p-5">
        <div className="mb-4 flex items-center justify-between"><h2 className="font-semibold">Pedidos recentes</h2><Link href="/admin/pedidos" className="text-xs text-accent hover:underline">Ver todos</Link></div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-sm">
            <thead className="text-left text-xs text-subtle"><tr><th className="pb-2 font-medium">Pedido</th><th className="pb-2 font-medium">Cliente</th><th className="pb-2 font-medium">Data</th><th className="pb-2 font-medium">Status</th><th className="pb-2 text-right font-medium">Total</th></tr></thead>
            <tbody>
              {recent.map((o) => (
                <tr key={o.id} className="border-t border-line">
                  <td className="py-2.5"><Link href={`/admin/pedidos/${o.id}`} className="font-medium hover:text-accent">#{o.number}</Link></td>
                  <td className="py-2.5 text-muted">{o.user.name}</td>
                  <td className="py-2.5 text-muted">{formatDateTime(o.createdAt)}</td>
                  <td className="py-2.5"><StatusBadge status={o.status} /></td>
                  <td className="py-2.5 text-right tabular-nums">{formatPrice(o.totalCents)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
