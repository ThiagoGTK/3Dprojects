/** /conta/pedidos/[id] — detalhe do pedido, com opção de pagar/cancelar se pendente. */
import Link from "next/link";
import { notFound } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { AlertTriangle, Download } from "lucide-react";
import { db } from "@/db";
import { orders } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { isMercadoPagoConfigured } from "@/lib/mercadopago";
import { formatDateTime, formatPrice } from "@/lib/utils";
import { StatusBadge } from "@/components/ui/status-badge";
import { PendingOrderActions } from "@/components/account/pending-order-actions";

const METHOD: Record<string, string> = { pix: "PIX", credit_card: "Cartão de crédito", debit_card: "Cartão de débito", gratuito: "Gratuito", account_money: "Saldo Mercado Pago" };

export default async function OrderDetail({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ novo?: string }> }) {
  const me = await requireUser("/conta/pedidos");
  const { id } = await params;
  const sp = await searchParams;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const o = await db.query.orders.findFirst({ where: and(eq(orders.id, id), eq(orders.userId, me.id)), with: { items: { with: { product: { columns: { slug: true } } } } } });
  if (!o) notFound();
  const mp = isMercadoPagoConfigured();

  return (
    <div className="space-y-5">
      <Link href="/conta/pedidos" className="text-sm text-muted hover:text-fg">← Todos os pedidos</Link>
      {sp.novo && o.status === "pending" && !mp && (
        <div className="flex gap-3 rounded-xl border border-warning/30 bg-warning/10 p-4 text-sm text-amber-200">
          <AlertTriangle className="size-5 shrink-0" />
          <p>Pedido registrado! O pagamento online da loja ainda está em configuração — nenhum valor foi cobrado. Assim que for ativado você poderá pagar por aqui, ou a equipe confirmará o pagamento e liberará seus arquivos.</p>
        </div>
      )}
      <div className="card p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div><h2 className="text-xl font-bold">Pedido #{o.number}</h2><p className="text-sm text-subtle">Realizado em {formatDateTime(o.createdAt)}</p></div>
          <StatusBadge status={o.status} />
        </div>
        <ul className="mt-6 divide-y divide-line border-y border-line">
          {o.items.map((i) => (
            <li key={i.id} className="flex items-center justify-between gap-4 py-3 text-sm">
              {i.product ? <Link href={`/modelo/${i.product.slug}`} className="hover:text-accent">{i.titleSnapshot}</Link> : <span>{i.titleSnapshot}</span>}
              <span>{formatPrice(i.priceCents)}</span>
            </li>
          ))}
        </ul>
        <dl className="ml-auto mt-4 max-w-xs space-y-1.5 text-sm">
          <div className="flex justify-between text-muted"><dt>Subtotal</dt><dd>{formatPrice(o.subtotalCents)}</dd></div>
          {o.discountCents > 0 && <div className="flex justify-between text-success"><dt>Desconto {o.couponCode && `(${o.couponCode})`}</dt><dd>− {formatPrice(o.discountCents)}</dd></div>}
          <div className="flex justify-between text-base font-bold"><dt>Total</dt><dd>{formatPrice(o.totalCents)}</dd></div>
        </dl>
        <div className="mt-6 grid gap-2 text-sm text-muted sm:grid-cols-2">
          {o.paymentMethod && <p>Forma de pagamento: <span className="text-fg">{METHOD[o.paymentMethod] ?? o.paymentMethod}</span></p>}
          {o.paidAt && <p>Pago em: <span className="text-fg">{formatDateTime(o.paidAt)}</span></p>}
        </div>
        <div className="mt-6 flex flex-wrap gap-3">
          {o.status === "paid" && <Link href="/conta/biblioteca" className="btn-primary"><Download className="size-4" /> Baixar arquivos</Link>}
          {o.status === "pending" && <PendingOrderActions orderId={o.id} paymentsEnabled={mp} />}
        </div>
      </div>
    </div>
  );
}
