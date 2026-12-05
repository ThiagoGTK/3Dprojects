/** Consultas de métricas do dashboard administrativo. */
import "server-only";
import { and, desc, eq, gte, lt, sql } from "drizzle-orm";
import { db } from "@/db";
import { orderItems, orders, products, users } from "@/db/schema";

/** Indicadores do período (em dias) comparados ao período anterior de mesmo tamanho. */
export async function getKpis(days: number) {
  const since = new Date(Date.now() - days * 864e5);
  const prev = new Date(Date.now() - 2 * days * 864e5);
  const q = (from: Date, to: Date) =>
    db
      .select({
        revenue: sql<number>`coalesce(sum(${orders.totalCents}),0)::int`,
        orders: sql<number>`count(*)::int`,
      })
      .from(orders)
      .where(and(eq(orders.status, "paid"), gte(orders.paidAt, from), lt(orders.paidAt, to)));
  const [[cur], [old], [{ customers }], [{ pending }], [{ total }]] = await Promise.all([
    q(since, new Date()),
    q(prev, since),
    db.select({ customers: sql<number>`count(*)::int` }).from(users).where(gte(users.createdAt, since)),
    db.select({ pending: sql<number>`count(*)::int` }).from(orders).where(eq(orders.status, "pending")),
    db.select({ total: sql<number>`coalesce(sum(${orders.totalCents}),0)::int` }).from(orders).where(eq(orders.status, "paid")),
  ]);
  const delta = (a: number, b: number) => (b === 0 ? null : ((a - b) / b) * 100);
  return {
    revenue: cur.revenue, revenueDelta: delta(cur.revenue, old.revenue),
    orders: cur.orders, ordersDelta: delta(cur.orders, old.orders),
    ticket: cur.orders ? Math.round(cur.revenue / cur.orders) : 0,
    newCustomers: customers, pending, totalRevenue: total,
  };
}

/** Faturamento e pedidos por dia (dias sem venda aparecem com zero). */
export async function getDailySeries(days: number) {
  const rows = await db.execute<{ day: string; revenue: number; orders: number }>(sql`
    select to_char(d.day, 'YYYY-MM-DD') as day,
           coalesce(sum(o.total_cents), 0)::int as revenue,
           count(o.id)::int as orders
    from generate_series((now() at time zone 'America/Sao_Paulo')::date - ${days - 1}::int, (now() at time zone 'America/Sao_Paulo')::date, interval '1 day') as d(day)
    left join orders o on o.status = 'paid' and (o.paid_at at time zone 'America/Sao_Paulo')::date = d.day
    group by d.day order by d.day`);
  return [...rows].map((r) => ({ day: r.day, revenue: Number(r.revenue) / 100, orders: Number(r.orders) }));
}

/** Produtos mais vendidos no período (por quantidade e receita). */
export async function getTopProducts(days: number, limit = 8) {
  const since = new Date(Date.now() - days * 864e5);
  return db
    .select({
      id: products.id, title: products.title, slug: products.slug,
      units: sql<number>`count(*)::int`,
      revenue: sql<number>`sum(${orderItems.priceCents})::int`,
    })
    .from(orderItems)
    .innerJoin(orders, eq(orders.id, orderItems.orderId))
    .innerJoin(products, eq(products.id, orderItems.productId))
    .where(and(eq(orders.status, "paid"), gte(orders.paidAt, since)))
    .groupBy(products.id)
    .orderBy(desc(sql`count(*)`), desc(sql`sum(${orderItems.priceCents})`))
    .limit(limit);
}

export async function getPaymentMethodSplit(days: number) {
  const since = new Date(Date.now() - days * 864e5);
  return db
    .select({ method: orders.paymentMethod, n: sql<number>`count(*)::int`, revenue: sql<number>`sum(${orders.totalCents})::int` })
    .from(orders)
    .where(and(eq(orders.status, "paid"), gte(orders.paidAt, since)))
    .groupBy(orders.paymentMethod)
    .orderBy(desc(sql`count(*)`));
}
