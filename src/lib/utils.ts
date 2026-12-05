/** Funções utilitárias usadas em todo o projeto. */
import clsx, { type ClassValue } from "clsx";

/** Junta classes CSS condicionalmente: cn("a", cond && "b") */
export const cn = (...c: ClassValue[]) => clsx(c);

const brl = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });

/** Formata centavos como moeda brasileira: 1990 -> "R$ 19,90" */
export const formatPrice = (cents: number) => brl.format(cents / 100);

/** Converte "19,90" ou "19.90" (texto digitado no admin) em centavos (1990). */
export function parsePriceToCents(v: string | null | undefined): number {
  if (!v) return 0;
  const n = Number(String(v).replace(/\s|R\$/g, "").replace(/\.(?=\d{3}(\D|$))/g, "").replace(",", "."));
  return Number.isFinite(n) && n > 0 ? Math.round(n * 100) : 0;
}

/** Data no formato brasileiro: 05/12/2026 */
export const formatDate = (d: Date | string) => new Date(d).toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" });
export const formatDateTime = (d: Date | string) =>
  new Date(d).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo", dateStyle: "short", timeStyle: "short" });

/** Gera um "slug" amigável para URL: "Vaso Espiral!" -> "vaso-espiral" */
export function slugify(s: string) {
  return s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

/** 1536000 -> "1,5 MB" */
export function formatBytes(b: number) {
  if (b < 1024) return `${b} B`;
  if (b < 1024 ** 2) return `${(b / 1024).toFixed(1).replace(".", ",")} KB`;
  return `${(b / 1024 ** 2).toFixed(1).replace(".", ",")} MB`;
}

/** 1540 -> "1,5 mil" */
export const compactNumber = (n: number) => new Intl.NumberFormat("pt-BR", { notation: "compact" }).format(n);

export const siteUrl = () => (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");
export const siteName = () => process.env.NEXT_PUBLIC_SITE_NAME ?? "Forja3D";

/** Status de pedido em português (para exibição). */
export const ORDER_STATUS_LABEL: Record<string, string> = {
  pending: "Aguardando pagamento",
  paid: "Pago",
  failed: "Pagamento recusado",
  cancelled: "Cancelado",
  refunded: "Reembolsado",
};
