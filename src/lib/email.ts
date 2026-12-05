/**
 * Envio de e-mails transacionais.
 * - Com SMTP configurado (.env), envia de verdade via nodemailer.
 * - Sem SMTP, apenas REGISTRA o e-mail na tabela email_log (visível em Admin > E-mails),
 *   o que permite testar recuperação de senha e confirmações em desenvolvimento.
 */
import "server-only";
import nodemailer from "nodemailer";
import { db } from "@/db";
import { emailLog } from "@/db/schema";
import { formatPrice, siteName, siteUrl } from "./utils";

const smtpConfigured = () => Boolean(process.env.SMTP_HOST);

export async function sendEmail(to: string, subject: string, html: string) {
  if (!smtpConfigured()) {
    await db.insert(emailLog).values({ to, subject, html, status: "logged" });
    console.info(`[email] (sem SMTP) para ${to}: ${subject}`);
    return;
  }
  try {
    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT ?? 587),
      secure: Number(process.env.SMTP_PORT) === 465,
      auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } : undefined,
    });
    await transporter.sendMail({ from: process.env.EMAIL_FROM ?? `${siteName()} <no-reply@localhost>`, to, subject, html });
    await db.insert(emailLog).values({ to, subject, html, status: "sent" });
  } catch (e) {
    // Falha no e-mail nunca deve derrubar a compra: registramos o erro
    await db.insert(emailLog).values({ to, subject, html, status: "error", error: String(e).slice(0, 500) });
    console.error("[email] erro", e);
  }
}

/* ------------------------- Modelos (templates) ------------------------- */
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

function layout(title: string, body: string) {
  return `<!doctype html><html><body style="margin:0;background:#0b0b14;font-family:Arial,sans-serif;color:#e5e7eb">
  <div style="max-width:560px;margin:0 auto;padding:32px 24px">
    <div style="font-size:22px;font-weight:bold;color:#fff;margin-bottom:24px">◆ ${esc(siteName())}</div>
    <div style="background:#151526;border:1px solid #2a2a40;border-radius:14px;padding:28px">
      <h1 style="font-size:20px;color:#fff;margin:0 0 16px">${esc(title)}</h1>${body}
    </div>
    <p style="font-size:12px;color:#6b7280;margin-top:24px">Você recebeu este e-mail porque possui uma conta em ${esc(siteName())}.</p>
  </div></body></html>`;
}
const button = (href: string, label: string) =>
  `<a href="${href}" style="display:inline-block;background:linear-gradient(90deg,#7c3aed,#06b6d4);color:#fff;text-decoration:none;padding:12px 22px;border-radius:10px;font-weight:bold;margin-top:12px">${esc(label)}</a>`;

export const emailTemplates = {
  welcome: (name: string) =>
    layout(`Bem-vindo(a), ${name}!`, `<p>Sua conta foi criada com sucesso. Explore milhares de modelos e comece a imprimir hoje mesmo.</p>${button(`${siteUrl()}/modelos`, "Explorar modelos")}`),

  passwordReset: (name: string, link: string) =>
    layout("Redefinição de senha", `<p>Olá, ${esc(name)}. Recebemos um pedido para redefinir sua senha.</p><p>O link é válido por <b>1 hora</b>. Se não foi você, ignore este e-mail.</p>${button(link, "Criar nova senha")}`),

  orderPaid: (name: string, orderNumber: number, items: { title: string; priceCents: number }[], totalCents: number) =>
    layout(
      `Pagamento confirmado — Pedido #${orderNumber}`,
      `<p>Olá, ${esc(name)}! Seu pagamento foi aprovado e os arquivos já estão liberados na sua biblioteca.</p>
       <table style="width:100%;border-collapse:collapse;margin:16px 0">${items
         .map((i) => `<tr><td style="padding:8px 0;border-bottom:1px solid #2a2a40">${esc(i.title)}</td><td style="padding:8px 0;border-bottom:1px solid #2a2a40;text-align:right">${formatPrice(i.priceCents)}</td></tr>`)
         .join("")}<tr><td style="padding:10px 0;font-weight:bold">Total</td><td style="text-align:right;font-weight:bold">${formatPrice(totalCents)}</td></tr></table>
       ${button(`${siteUrl()}/conta/biblioteca`, "Baixar meus arquivos")}`,
    ),
};
