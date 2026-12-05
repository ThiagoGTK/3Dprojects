/** Layout do painel: protegido por `requireAdmin` (somente perfil administrador). */
import type { Metadata } from "next";
import { eq, sql } from "drizzle-orm";
import { ShieldCheck } from "lucide-react";
import { db } from "@/db";
import { contactMessages } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";
import { isMercadoPagoConfigured, isTestMode } from "@/lib/mercadopago";
import { AdminNav } from "@/components/admin/admin-nav";

export const metadata: Metadata = { title: { default: "Painel administrativo", template: "%s | Admin Forja3D" }, robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const admin = await requireAdmin();
  const [{ n }] = await db.select({ n: sql<number>`count(*)::int` }).from(contactMessages).where(eq(contactMessages.read, false));
  const mp = isMercadoPagoConfigured();
  return (
    <div className="container-x max-w-[1400px] py-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <p className="flex items-center gap-2 text-sm text-muted"><ShieldCheck className="size-4 text-accent" /> Painel administrativo · {admin.email}</p>
        <span className={`badge ${mp ? (isTestMode() ? "bg-accent/15 text-cyan-200" : "bg-success/15 text-green-300") : "bg-warning/15 text-amber-200"}`}>
          Mercado Pago: {mp ? (isTestMode() ? "modo de TESTE" : "produção") : "não configurado"}
        </span>
      </div>
      <div className="grid gap-8 lg:grid-cols-[210px_1fr]">
        <aside><AdminNav unread={n} /></aside>
        <div className="min-w-0">{children}</div>
      </div>
    </div>
  );
}
