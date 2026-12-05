/**
 * Regras de negócio de pedidos: confirmação de pagamento e liberação de downloads.
 *
 * `markOrderPaid` é IDEMPOTENTE: o Mercado Pago pode enviar o mesmo webhook várias vezes,
 * e o cliente pode voltar à página de retorno — o pedido só é processado uma única vez
 * (o UPDATE só altera pedidos que ainda NÃO estão pagos).
 */
import "server-only";
import { and, eq, inArray, ne, sql } from "drizzle-orm";
import { db } from "@/db";
import { coupons, entitlements, orderItems, orders, products, users } from "@/db/schema";
import { emailTemplates, sendEmail } from "./email";
import type { MPPayment } from "./mercadopago";

export async function markOrderPaid(orderId: string, info: { provider: string; paymentId?: string; method?: string; detail?: string }) {
  const result = await db.transaction(async (tx) => {
    // 1) Marca como pago apenas se ainda não estava (garante idempotência)
    const [order] = await tx
      .update(orders)
      .set({ status: "paid", paidAt: new Date(), updatedAt: new Date(), paymentProvider: info.provider, paymentId: info.paymentId ?? null, paymentMethod: info.method ?? null, paymentStatusDetail: info.detail ?? null })
      .where(and(eq(orders.id, orderId), ne(orders.status, "paid")))
      .returning();
    if (!order) return null; // já estava pago

    const items = await tx.select().from(orderItems).where(eq(orderItems.orderId, orderId));
    const productIds = items.map((i) => i.productId).filter((x): x is string => !!x);

    // 2) Libera o acesso (entitlement) a cada produto comprado
    if (productIds.length) {
      await tx
        .insert(entitlements)
        .values(productIds.map((productId) => ({ userId: order.userId, productId, orderId, source: "purchase" as const })))
        .onConflictDoNothing();
      // 3) Atualiza contador de vendas (usado em "Mais vendidos")
      await tx.update(products).set({ salesCount: sql`${products.salesCount} + 1` }).where(inArray(products.id, productIds));
    }
    // 4) Contabiliza o uso do cupom
    if (order.couponId) await tx.update(coupons).set({ usedCount: sql`${coupons.usedCount} + 1` }).where(eq(coupons.id, order.couponId));
    return { order, items };
  });

  // 5) E-mail de confirmação (fora da transação)
  if (result) {
    const [u] = await db.select().from(users).where(eq(users.id, result.order.userId));
    if (u)
      await sendEmail(
        u.email,
        `Pagamento confirmado — Pedido #${result.order.number}`,
        emailTemplates.orderPaid(u.name, result.order.number!, result.items.map((i) => ({ title: i.titleSnapshot, priceCents: i.priceCents })), result.order.totalCents),
      );
  }
  return Boolean(result);
}

/** Aplica o status de um pagamento do Mercado Pago ao pedido correspondente. */
export async function applyMercadoPagoPayment(p: MPPayment) {
  if (!p.external_reference) return;
  const [order] = await db.select().from(orders).where(eq(orders.id, p.external_reference)).limit(1);
  if (!order) return;

  const method = p.payment_type_id === "bank_transfer" || p.payment_method_id === "pix" ? "pix" : p.payment_type_id;
  if (p.status === "approved") {
    // Proteção: o valor pago precisa ser igual ao total do pedido
    if (Math.round(p.transaction_amount * 100) < order.totalCents) {
      console.error(`[mp] valor divergente no pedido ${order.id}: pago ${p.transaction_amount}`);
      return;
    }
    await markOrderPaid(order.id, { provider: "mercadopago", paymentId: String(p.id), method, detail: p.status_detail });
  } else if (["rejected", "cancelled"].includes(p.status) && order.status === "pending") {
    await db.update(orders).set({ status: p.status === "rejected" ? "failed" : "cancelled", paymentId: String(p.id), paymentStatusDetail: p.status_detail, updatedAt: new Date() }).where(eq(orders.id, order.id));
  } else if (["refunded", "charged_back"].includes(p.status) && order.status === "paid") {
    await revokeOrder(order.id);
  } else if (order.status === "pending") {
    await db.update(orders).set({ paymentId: String(p.id), paymentMethod: method, paymentStatusDetail: p.status_detail, updatedAt: new Date() }).where(eq(orders.id, order.id));
  }
}

/** Estorno: marca como reembolsado e remove o acesso aos arquivos do pedido. */
export async function revokeOrder(orderId: string) {
  await db.transaction(async (tx) => {
    await tx.update(orders).set({ status: "refunded", updatedAt: new Date() }).where(eq(orders.id, orderId));
    await tx.delete(entitlements).where(eq(entitlements.orderId, orderId));
  });
}
