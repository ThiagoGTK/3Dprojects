/**
 * Integração com o Mercado Pago (Checkout Pro) via API REST oficial.
 *
 * - O cliente é redirecionado ao Mercado Pago, onde escolhe PIX ou cartão de crédito.
 * - A confirmação NUNCA é baseada no que o navegador informa: sempre consultamos
 *   o pagamento na API do Mercado Pago (fonte da verdade) antes de liberar downloads.
 * - Use credenciais de TESTE (prefixo TEST-) até configurar as de produção.
 *
 * Docs: https://www.mercadopago.com.br/developers/pt/docs/checkout-pro/landing
 */
import "server-only";
import crypto from "node:crypto";
import { siteName, siteUrl } from "./utils";

const API = () => process.env.MERCADOPAGO_API_BASE ?? "https://api.mercadopago.com";
const token = () => process.env.MERCADOPAGO_ACCESS_TOKEN ?? "";

/** O pagamento online só fica disponível com o access token configurado. */
export const isMercadoPagoConfigured = () => token().length > 10;
export const isTestMode = () => token().startsWith("TEST-");

async function mp<T>(pathname: string, init?: RequestInit & { idempotencyKey?: string }): Promise<T> {
  const res = await fetch(`${API()}${pathname}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${token()}`,
      "Content-Type": "application/json",
      ...(init?.idempotencyKey ? { "X-Idempotency-Key": init.idempotencyKey } : {}),
    },
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Mercado Pago ${res.status}: ${(await res.text()).slice(0, 300)}`);
  return res.json() as Promise<T>;
}

type PreferenceInput = {
  orderId: string;
  orderNumber: number;
  items: { id: string; title: string; priceCents: number }[];
  totalCents: number;
  discountCents: number;
  payer: { email: string; name: string };
};

/** Cria a "preferência" de pagamento e devolve a URL para onde o cliente deve ir. */
export async function createPreference(input: PreferenceInput) {
  const base = siteUrl();
  // O MP não aceita itens com valor negativo; com desconto, enviamos um item consolidado.
  const items =
    input.discountCents > 0
      ? [{ id: input.orderId, title: `Pedido #${input.orderNumber} — ${input.items.length} arquivo(s) 3D`, quantity: 1, unit_price: input.totalCents / 100, currency_id: "BRL" }]
      : input.items.map((i) => ({ id: i.id, title: i.title, quantity: 1, unit_price: i.priceCents / 100, currency_id: "BRL", category_id: "digital_goods" }));

  const body: Record<string, unknown> = {
    items,
    payer: { email: input.payer.email, name: input.payer.name },
    external_reference: input.orderId, // liga o pagamento ao nosso pedido
    statement_descriptor: siteName().slice(0, 13).toUpperCase(),
    back_urls: {
      success: `${base}/checkout/retorno?pedido=${input.orderId}`,
      pending: `${base}/checkout/retorno?pedido=${input.orderId}`,
      failure: `${base}/checkout/retorno?pedido=${input.orderId}`,
    },
    payment_methods: { installments: 12, excluded_payment_types: [{ id: "ticket" }] }, // PIX + cartão (sem boleto)
    expires: true,
    expiration_date_to: new Date(Date.now() + 24 * 3600e3).toISOString(),
  };
  // O MP só aceita auto_return e webhook com URLs públicas (https)
  if (base.startsWith("https://")) {
    body.auto_return = "approved";
    body.notification_url = `${base}/api/webhooks/mercadopago`;
  }
  const pref = await mp<{ id: string; init_point: string; sandbox_init_point?: string }>("/checkout/preferences", {
    method: "POST",
    body: JSON.stringify(body),
    idempotencyKey: `pref-${input.orderId}`,
  });
  return { preferenceId: pref.id, url: isTestMode() ? pref.sandbox_init_point ?? pref.init_point : pref.init_point };
}

export type MPPayment = {
  id: number;
  status: "approved" | "pending" | "in_process" | "authorized" | "rejected" | "cancelled" | "refunded" | "charged_back";
  status_detail: string;
  external_reference: string | null;
  transaction_amount: number;
  payment_method_id: string;
  payment_type_id: string;
};

/** Consulta um pagamento direto na API (fonte da verdade). */
export const getPayment = (id: string) => mp<MPPayment>(`/v1/payments/${encodeURIComponent(id)}`);

/** Busca o pagamento mais recente de um pedido (usado na página de retorno). */
export async function findPaymentByOrder(orderId: string) {
  const r = await mp<{ results: MPPayment[] }>(`/v1/payments/search?external_reference=${encodeURIComponent(orderId)}&sort=date_created&criteria=desc`);
  return r.results?.[0] ?? null;
}

/**
 * Valida a assinatura do webhook (cabeçalho x-signature).
 * Manifesto: "id:<data.id>;request-id:<x-request-id>;ts:<ts>;" assinado com HMAC-SHA256.
 */
export function verifyWebhookSignature(xSignature: string | null, xRequestId: string | null, dataId: string): boolean {
  const secret = process.env.MERCADOPAGO_WEBHOOK_SECRET;
  if (!secret) return true; // sem segredo configurado, a segurança vem da consulta à API
  if (!xSignature) return false;
  const parts = Object.fromEntries(xSignature.split(",").map((p) => p.trim().split("=") as [string, string]));
  if (!parts.ts || !parts.v1) return false;
  const manifest = `id:${dataId.toLowerCase()};request-id:${xRequestId ?? ""};ts:${parts.ts};`;
  const expected = crypto.createHmac("sha256", secret).update(manifest).digest("hex");
  return expected.length === parts.v1.length && crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(parts.v1));
}
