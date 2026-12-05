/**
 * /checkout/retorno — página para onde o Mercado Pago devolve o cliente.
 * Os parâmetros da URL NÃO são confiáveis: consultamos a API do MP para saber o status real.
 */
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { CheckCircle2, Clock, Download, XCircle } from "lucide-react";
import { db } from "@/db";
import { orders } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { findPaymentByOrder, getPayment, isMercadoPagoConfigured } from "@/lib/mercadopago";
import { applyMercadoPagoPayment } from "@/lib/orders";
import { formatPrice } from "@/lib/utils";
import { RefreshOnPending } from "./refresh";

export const metadata: Metadata = { title: "Status do pagamento", robots: { index: false } };

export default async function ReturnPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const user = await requireUser("/conta/pedidos");
  const orderId = sp.pedido ?? sp.external_reference;
  if (!orderId || !/^[0-9a-f-]{36}$/i.test(orderId)) redirect("/conta/pedidos");

  let [order] = await db.select().from(orders).where(and(eq(orders.id, orderId), eq(orders.userId, user.id)));
  if (!order) redirect("/conta/pedidos");

  // Confirma o status consultando o Mercado Pago (caso o webhook ainda não tenha chegado)
  if (order.status === "pending" && isMercadoPagoConfigured()) {
    try {
      const payment = sp.payment_id ? await getPayment(sp.payment_id) : await findPaymentByOrder(order.id);
      if (payment && payment.external_reference === order.id) await applyMercadoPagoPayment(payment);
      [order] = await db.select().from(orders).where(eq(orders.id, order.id));
    } catch (e) {
      console.error("[retorno]", e);
    }
  }

  const ui = {
    paid: { Icon: CheckCircle2, color: "text-success", title: "Pagamento aprovado!", text: "Seus arquivos já estão liberados na sua biblioteca. Enviamos a confirmação por e-mail." },
    pending: { Icon: Clock, color: "text-warning", title: "Pagamento em processamento", text: "Assim que o Mercado Pago confirmar (PIX costuma levar segundos), liberamos os downloads automaticamente. Esta página se atualiza sozinha." },
    failed: { Icon: XCircle, color: "text-danger", title: "Pagamento não aprovado", text: "O pagamento foi recusado. Você pode tentar novamente com outro meio de pagamento em “Meus pedidos”." },
    cancelled: { Icon: XCircle, color: "text-danger", title: "Pedido cancelado", text: "Este pedido foi cancelado." },
    refunded: { Icon: XCircle, color: "text-subtle", title: "Pedido reembolsado", text: "Este pedido foi reembolsado." },
  }[order.status];

  return (
    <div className="container-x grid min-h-[60vh] place-items-center py-16">
      {order.status === "pending" && <RefreshOnPending />}
      <div className="card glow w-full max-w-lg p-8 text-center animate-fade-up">
        <ui.Icon className={`mx-auto size-16 ${ui.color}`} />
        <h1 className="mt-4 text-2xl font-bold">{ui.title}</h1>
        <p className="mt-2 text-muted">{ui.text}</p>
        <p className="mt-4 text-sm text-subtle">Pedido #{order.number} · {formatPrice(order.totalCents)}</p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          {order.status === "paid" && <Link href="/conta/biblioteca" className="btn-primary"><Download className="size-4" /> Ir para meus downloads</Link>}
          <Link href={`/conta/pedidos/${order.id}`} className="btn-outline">Ver pedido</Link>
        </div>
      </div>
    </div>
  );
}
