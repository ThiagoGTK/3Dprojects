/**
 * GET /api/download/:fileId — DOWNLOAD PROTEGIDO de arquivos 3D.
 *
 * Regras:
 *  1. Precisa estar logado.
 *  2. Precisa ter "entitlement" (compra paga, item gratuito resgatado ou liberação do admin).
 *     Administradores podem baixar qualquer arquivo.
 *  3. Limite de 60 downloads por hora por usuário (evita abuso/compartilhamento de conta).
 * Os arquivos nunca ficam em pasta pública: são lidos do storage privado (ou URL assinada de 60s no S3).
 */
import { and, eq, gt, sql } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { downloads, productFiles, products } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { hasEntitlement } from "@/lib/queries";
import { getPrivateDownload } from "@/lib/storage";

export async function GET(req: Request, { params }: { params: Promise<{ fileId: string }> }) {
  const { fileId } = await params;
  const me = await getCurrentUser();
  if (!me) return NextResponse.redirect(new URL(`/entrar?next=/conta/biblioteca`, req.url));
  if (!/^[0-9a-f-]{36}$/i.test(fileId)) return new NextResponse("Arquivo não encontrado", { status: 404 });

  const [file] = await db.select().from(productFiles).where(eq(productFiles.id, fileId)).limit(1);
  if (!file) return new NextResponse("Arquivo não encontrado", { status: 404 });

  if (me.role !== "admin" && !(await hasEntitlement(me.id, file.productId)))
    return new NextResponse("Você não tem acesso a este arquivo. Compre o modelo para liberar o download.", { status: 403 });

  const [{ n }] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(downloads)
    .where(and(eq(downloads.userId, me.id), gt(downloads.createdAt, new Date(Date.now() - 3600e3))));
  if (n >= 60) return new NextResponse("Limite de downloads atingido. Tente novamente em 1 hora.", { status: 429 });

  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null;
  await db.insert(downloads).values({ userId: me.id, fileId, ip });
  await db.update(products).set({ downloadsCount: sql`${products.downloadsCount} + 1` }).where(eq(products.id, file.productId));

  const result = await getPrivateDownload(file.storageKey, file.filename);
  if ("redirect" in result) return NextResponse.redirect(result.redirect);
  return new NextResponse(result.stream, {
    headers: {
      "Content-Type": "application/octet-stream",
      "Content-Length": String(result.size),
      "Content-Disposition": `attachment; filename="${file.filename.replace(/"/g, "")}"`,
      "Cache-Control": "private, no-store",
    },
  });
}
