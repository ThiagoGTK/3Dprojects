/**
 * Substitui "@/app/actions/checkout" na vitrine estática.
 * - getCartSnapshot: confere preços com o catálogo exportado (igual à loja).
 * - applyCouponAction: valida os cupons ativos com as mesmas regras de valor mínimo e cálculo.
 * - checkoutAction: NÃO cria pedido nem simula pagamento; explica que é uma demonstração.
 */
import { formatPrice } from "@/lib/utils";
import { COUPONS, PRODUCTS } from "../lib/data";
import { DEMO_MSG } from "./engagement";

export async function getCartSnapshot(ids: string[]) {
  const products = PRODUCTS.filter((p) => ids.includes(p.id)).map((p) => ({ id: p.id, title: p.title, priceCents: p.priceCents }));
  return { products, owned: [] as string[] };
}

export async function applyCouponAction(code: string, ids: string[]) {
  const subtotal = PRODUCTS.filter((p) => ids.includes(p.id)).reduce((t, p) => t + p.priceCents, 0);
  const c = COUPONS.find((x) => x.code === code.trim().toUpperCase());
  if (!c) return { ok: false as const, error: "Cupom inválido ou inativo." };
  if (subtotal < c.minSubtotalCents) return { ok: false as const, error: `Pedido mínimo de ${formatPrice(c.minSubtotalCents)} para este cupom.` };
  // Mesmo cálculo de src/lib/coupons.ts: percentual arredondado, nunca maior que o subtotal
  const d = c.type === "percent" ? Math.round((subtotal * Math.min(c.value, 100)) / 100) : c.value;
  const label = c.type === "percent" ? `${c.value}% de desconto` : `${formatPrice(c.value)} de desconto`;
  return { ok: true as const, code: c.code, discountCents: Math.min(d, subtotal), label };
}

export type CheckoutResult = { redirect: string } | { error: string } | { login: true };
export async function checkoutAction(_ids: string[], _couponCode?: string): Promise<CheckoutResult> {
  return { error: `Pedido não criado. ${DEMO_MSG}` };
}
