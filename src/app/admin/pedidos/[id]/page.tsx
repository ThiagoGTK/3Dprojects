/** /admin/pedidos/[id] — detalhe do pedido + ações (confirmar manualmente, cancelar, reembolsar). */
import Link from "next/link";
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { orders } from "@/db/schema";
import { cancelOrderAction, confirmOrderManuallyAction, refundOrderAction } from "@/app/actions/admin";
import { ActionButton } from "@/components/admin/action-button";
import { StatusBadge } from "@/components/ui/status-badge";
import { formatDateTime, formatPrice } from "@/lib/utils";

export const metadata = { title: "Pedido" };

export default async function AdminOrderDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const o = await db.query.orders.findFirst({ where: eq(orders.id, id), with: { user: true, items: { with: { product: { columns: { id: true, slug: true } } } } } });
  if (!o) notFound();
  const info: [string, string | null][] = [
    ["Cliente", `${o.user.name} (${o.user.email})`], ["Criado em", formatDateTime(o.createdAt)], ["Pago em", o.paidAt ? formatDateTime(o.paidAt) : null],
    ["Gateway", o.paymentProvider], ["Forma de pagamento", o.paymentMethod], ["ID do pagamento", o.paymentId], ["Preferência MP", o.preferenceId], ["Detalhe do status", o.paymentStatusDetail], ["Cupom", o.couponCode],
  ];
  return (
    <div className="space-y-5">
      <Link href="/admin/pedidos" className="text-sm text-muted hover:text-fg">← Pedidos</Link>
      <div className="flex flex-wrap items-center gap-3"><h1 className="text-2xl font-bold">Pedido #{o.number}</h1><StatusBadge status={o.status} /></div>
      <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
        <section className="card p-5">
          <h2 className="mb-3 font-semibold">Itens</h2>
          <ul className="divide-y divide-line">
            {o.items.map((i) => <li key={i.id} className="flex justify-between py-2.5 text-sm">{i.product ? <Link href={`/admin/produtos/${i.product.id}`} className="hover:text-accent">{i.titleSnapshot}</Link> : i.titleSnapshot}<span>{formatPrice(i.priceCents)}</span></li>)}
          </ul>
          <dl className="mt-4 space-y-1 border-t border-line pt-4 text-sm">
            <div className="flex justify-between text-muted"><dt>Subtotal</dt><dd>{formatPrice(o.subtotalCents)}</dd></div>
            <div className="flex justify-between text-muted"><dt>Desconto</dt><dd>− {formatPrice(o.discountCents)}</dd></div>
            <div className="flex justify-between font-bold"><dt>Total</dt><dd>{formatPrice(o.totalCents)}</dd></div>
          </dl>
        </section>
        <aside className="space-y-4">
          <section className="card p-5">
            <h2 className="mb-3 font-semibold">Pagamento</h2>
            <dl className="space-y-2 text-sm">{info.filter(([, v]) => v).map(([k, v]) => <div key={k}><dt className="text-xs text-subtle">{k}</dt><dd className="break-all">{v}</dd></div>)}</dl>
          </section>
          <section className="card space-y-2 p-5">
            <h2 className="mb-1 font-semibold">Ações</h2>
            {o.status === "pending" && (
              <>
                <ActionButton action={confirmOrderManuallyAction.bind(null, o.id)} confirm="Confirmar que o pagamento foi RECEBIDO fora do Mercado Pago? Os downloads serão liberados." className="btn-primary w-full" success="Pagamento confirmado e downloads liberados">Confirmar pagamento manualmente</ActionButton>
                <p className="text-xs text-subtle">Use apenas quando o valor foi recebido por outro meio (ex.: PIX direto). Pagamentos pelo Mercado Pago são confirmados automaticamente.</p>
                <ActionButton action={cancelOrderAction.bind(null, o.id)} confirm="Cancelar este pedido?" className="btn-outline w-full">Cancelar pedido</ActionButton>
              </>
            )}
            {o.status === "paid" && (
              <>
                <ActionButton action={refundOrderAction.bind(null, o.id)} confirm="Marcar como reembolsado e REMOVER o acesso do cliente aos arquivos?" className="btn-danger w-full">Marcar como reembolsado</ActionButton>
                <p className="text-xs text-subtle">O estorno do dinheiro deve ser feito no painel do Mercado Pago (o webhook também atualiza o pedido automaticamente).</p>
              </>
            )}
            <Link href={`/admin/usuarios/${o.userId}`} className="btn-ghost w-full">Ver cliente</Link>
          </section>
        </aside>
      </div>
    </div>
  );
}
