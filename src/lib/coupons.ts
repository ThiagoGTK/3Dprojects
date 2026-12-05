/** Validação e cálculo de cupons de desconto. */
import "server-only";
import { and, eq, inArray, sql } from "drizzle-orm";
import { db } from "@/db";
import { coupons, orders, type Coupon } from "@/db/schema";
import { formatPrice } from "./utils";

export type CouponResult = { ok: true; coupon: Coupon; discountCents: number } | { ok: false; error: string };

/** Calcula o desconto em centavos (nunca maior que o subtotal). */
export function computeDiscount(c: Pick<Coupon, "type" | "value">, subtotalCents: number) {
  const d = c.type === "percent" ? Math.round((subtotalCents * Math.min(c.value, 100)) / 100) : c.value;
  return Math.min(d, subtotalCents);
}

/** Verifica todas as regras do cupom para este cliente e subtotal. */
export async function validateCoupon(rawCode: string, subtotalCents: number, userId?: string): Promise<CouponResult> {
  const code = rawCode.trim().toUpperCase();
  if (!code) return { ok: false, error: "Informe um cupom." };
  const [c] = await db.select().from(coupons).where(eq(coupons.code, code)).limit(1);
  const now = new Date();
  if (!c || !c.active) return { ok: false, error: "Cupom inválido ou inativo." };
  if (c.startsAt && c.startsAt > now) return { ok: false, error: "Este cupom ainda não está válido." };
  if (c.expiresAt && c.expiresAt < now) return { ok: false, error: "Este cupom expirou." };
  if (c.maxUses != null && c.usedCount >= c.maxUses) return { ok: false, error: "Este cupom atingiu o limite de usos." };
  if (subtotalCents < c.minSubtotalCents) return { ok: false, error: `Pedido mínimo de ${formatPrice(c.minSubtotalCents)} para este cupom.` };
  if (c.onePerUser && userId) {
    const [{ n }] = await db
      .select({ n: sql<number>`count(*)::int` })
      .from(orders)
      .where(and(eq(orders.userId, userId), eq(orders.couponId, c.id), inArray(orders.status, ["paid"])));
    if (n > 0) return { ok: false, error: "Você já utilizou este cupom." };
  }
  return { ok: true, coupon: c, discountCents: computeDiscount(c, subtotalCents) };
}
