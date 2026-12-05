/**
 * POST /api/webhooks/mercadopago — notificações de pagamento do Mercado Pago.
 *
 * 1. Valida a assinatura (x-signature) quando MERCADOPAGO_WEBHOOK_SECRET está configurado.
 * 2. Registra o evento (auditoria).
 * 3. CONSULTA o pagamento na API do Mercado Pago (não confiamos no corpo da requisição).
 * 4. Atualiza o pedido e libera os downloads se aprovado (processo idempotente).
 * Sempre responde 200 rapidamente para o MP não reenviar indefinidamente.
 */
import { NextResponse } from "next/server";
import { db } from "@/db";
import { paymentEvents } from "@/db/schema";
import { getPayment, isMercadoPagoConfigured, verifyWebhookSignature } from "@/lib/mercadopago";
import { applyMercadoPagoPayment } from "@/lib/orders";

export async function POST(req: Request) {
  const url = new URL(req.url);
  const raw = await req.text();
  let body: { type?: string; action?: string; data?: { id?: string | number } } = {};
  try { body = JSON.parse(raw || "{}"); } catch {}

  const type = body.type ?? url.searchParams.get("type") ?? url.searchParams.get("topic");
  const dataId = String(url.searchParams.get("data.id") ?? body.data?.id ?? url.searchParams.get("id") ?? "");

  if (!verifyWebhookSignature(req.headers.get("x-signature"), req.headers.get("x-request-id"), dataId)) {
    return NextResponse.json({ error: "assinatura inválida" }, { status: 401 });
  }
  await db.insert(paymentEvents).values({ provider: "mercadopago", externalId: dataId || null, type: type ?? null, payload: raw.slice(0, 10000) });

  if (type === "payment" && dataId && isMercadoPagoConfigured()) {
    try {
      const payment = await getPayment(dataId);
      await applyMercadoPagoPayment(payment);
    } catch (e) {
      console.error("[webhook mp]", e);
      return NextResponse.json({ ok: false }, { status: 500 }); // MP tentará novamente
    }
  }
  return NextResponse.json({ ok: true });
}
