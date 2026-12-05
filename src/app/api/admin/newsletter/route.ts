/** GET /api/admin/newsletter — exporta os inscritos em CSV (somente admin). */
import { desc } from "drizzle-orm";
import { db } from "@/db";
import { newsletterSubscribers } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";

export async function GET() {
  const me = await getCurrentUser();
  if (me?.role !== "admin") return new Response("Acesso negado", { status: 403 });
  const rows = await db.select().from(newsletterSubscribers).orderBy(desc(newsletterSubscribers.createdAt));
  // BOM (﻿) faz o Excel abrir acentos corretamente; ";" é o separador padrão do Excel em pt-BR
  const csv = "﻿email;data_inscricao\n" + rows.map((r) => `${r.email};${r.createdAt.toISOString()}`).join("\n");
  return new Response(csv, { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": 'attachment; filename="newsletter.csv"' } });
}
