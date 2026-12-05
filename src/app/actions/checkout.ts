"use server";
/**
 * Checkout: os preços SEMPRE vêm do banco (nunca do navegador), evitando fraudes
 * em que alguém altera o preço no localStorage.
 */
import { and, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { entitlements, orderItems, orders, products } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { validateCoupon } from "@/lib/coupons";
import { createPreference, isMercadoPagoConfigured } from "@/lib/mercadopago";
import { markOrderPaid } from "@/lib/orders";

/** Dados atualizados dos itens do carrinho + quais o usuário já possui. */
export async function getCartSnapshot(ids: string[]) {
  const clean = [...new Set(ids)].filter((id) => /^[0-9a-f-]{36}$/i.test(id)).slice(0, 50);
  if (!clean.length) return { products: [], owned: [] as string[] };
  const rows = await db
    .select({ id: products.id, slug: products.slug, title: products.title, priceCents: products.priceCents, status: products.status })
    .from(products)
    .where(inArray(products.id, clean));
  const me = await getCurrentUser();
  const owned = me
    ? (await db.select({ id: entitlements.productId }).from(entitlements).where(and(eq(entitlements.userId, me.id), inArray(entitlements.productId, clean)))).map((r) => r.id)
    : [];
  return { products: rows.filter((r) => r.status === "published"), owned };
}

async function loadPurchasable(ids: string[], userId: string) {
  const snap = await getCartSnapshot(ids);
  void userId;
  return snap.products.filter((p) => !snap.owned.includes(p.id));
}

export async function applyCouponAction(code: string, ids: string[]) {
  const me = await getCurrentUser();
  const items = me ? await loadPurchasable(ids, me.id) : (await getCartSnapshot(ids)).products;
  const subtotal = items.reduce((t, p) => t + p.priceCents, 0);
  const r = await validateCoupon(code, subtotal, me?.id);
  if (!r.ok) return { ok: false as const, error: r.error };
  return { ok: true as const, code: r.coupon.code, discountCents: r.discountCents, label: r.coupon.type === "percent" ? `${r.coupon.value}% de desconto` : "Desconto fixo" };
}

export type CheckoutResult = { redirect: string } | { error: string } | { login: true };

/** Cria o pedido e decide o próximo passo (Mercado Pago, gratuito ou aguardando configuração). */
export async function checkoutAction(ids: string[], couponCode?: string): Promise<CheckoutResult> {
  const me = await getCurrentUser();
  if (!me) return { login: true };
  const items = await loadPurchasable(ids, me.id);
  if (!items.length) return { error: "Seu carrinho não possui itens disponíveis para compra (você talvez já possua esses arquivos)." };

  const subtotal = items.reduce((t, p) => t + p.priceCents, 0);
  let discount = 0;
  let couponId: string | null = null;
  let code: string | null = null;
  if (couponCode) {
    const r = await validateCoupon(couponCode, subtotal, me.id);
    if (!r.ok) return { error: r.error };
    discount = r.discountCents;
    couponId = r.coupon.id;
    code = r.coupon.code;
  }
  const total = subtotal - discount;
  if (total > 0 && total < 100) return { error: "O valor mínimo para pagamento online é R$ 1,00." };

  const order = await db.transaction(async (tx) => {
    const [o] = await tx.insert(orders).values({ userId: me.id, subtotalCents: subtotal, discountCents: discount, totalCents: total, couponId, couponCode: code }).returning();
    await tx.insert(orderItems).values(items.map((p) => ({ orderId: o.id, productId: p.id, titleSnapshot: p.title, priceCents: p.priceCents })));
    return o;
  });

  // Pedido de valor zero (itens gratuitos ou cupom de 100%): libera na hora
  if (total === 0) {
    await markOrderPaid(order.id, { provider: "free", method: "gratuito" });
    return { redirect: `/checkout/retorno?pedido=${order.id}` };
  }

  // Sem credenciais do Mercado Pago: o pedido fica pendente (não simulamos pagamento)
  if (!isMercadoPagoConfigured()) {
    await db.update(orders).set({ paymentProvider: "pendente-configuracao" }).where(eq(orders.id, order.id));
    return { redirect: `/conta/pedidos/${order.id}?novo=1` };
  }

  try {
    const pref = await createPreference({
      orderId: order.id,
      orderNumber: order.number!,
      items: items.map((p) => ({ id: p.id, title: p.title, priceCents: p.priceCents })),
      totalCents: total,
      discountCents: discount,
      payer: { email: me.email, name: me.name },
    });
    await db.update(orders).set({ paymentProvider: "mercadopago", preferenceId: pref.preferenceId }).where(eq(orders.id, order.id));
    return { redirect: pref.url };
  } catch (e) {
    console.error("[checkout] erro ao criar preferência", e);
    return { error: "Não foi possível iniciar o pagamento agora. Seu pedido foi salvo em 'Meus pedidos' — tente pagar novamente em instantes." };
  }
}

/** Gera um novo link de pagamento para um pedido pendente (botão "Pagar agora" em Meus pedidos). */
export async function payPendingOrderAction(orderId: string): Promise<CheckoutResult> {
  const me = await getCurrentUser();
  if (!me) return { login: true };
  const o = await db.query.orders.findFirst({ where: and(eq(orders.id, orderId), eq(orders.userId, me.id)), with: { items: true } });
  if (!o || o.status !== "pending") return { error: "Este pedido não está aguardando pagamento." };
  if (!isMercadoPagoConfigured()) return { error: "O pagamento online ainda não foi configurado pela loja. Tente novamente mais tarde." };
  try {
    const pref = await createPreference({
      orderId: o.id, orderNumber: o.number!, totalCents: o.totalCents, discountCents: o.discountCents,
      items: o.items.map((i) => ({ id: i.productId ?? i.id, title: i.titleSnapshot, priceCents: i.priceCents })),
      payer: { email: me.email, name: me.name },
    });
    await db.update(orders).set({ paymentProvider: "mercadopago", preferenceId: pref.preferenceId }).where(eq(orders.id, o.id));
    return { redirect: pref.url };
  } catch (e) {
    console.error(e);
    return { error: "Falha ao comunicar com o Mercado Pago. Tente novamente." };
  }
}

/** Cliente cancela um pedido que ainda não foi pago. */
export async function cancelPendingOrderAction(orderId: string) {
  const me = await getCurrentUser();
  if (!me) return;
  await db.update(orders).set({ status: "cancelled", updatedAt: new Date() }).where(and(eq(orders.id, orderId), eq(orders.userId, me.id), eq(orders.status, "pending")));
}
