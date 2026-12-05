/**
 * POST /api/admin/upload — upload de imagens, arquivos 3D (STL/3MF/OBJ) e prévia 3D.
 * Somente administradores. Campos do formulário: productId, kind (image | file | preview), file.
 *
 * - image   -> storage PÚBLICO (exibida na loja)
 * - file    -> storage PRIVADO (entregue apenas a compradores)
 * - preview -> STL leve PÚBLICO para o visualizador 3D da página do produto
 */
import crypto from "node:crypto";
import { eq, sql } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { productFiles, productImages, products } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { publicUrl, putObject } from "@/lib/storage";

export const runtime = "nodejs";
const IMAGE_EXT = ["jpg", "jpeg", "png", "webp", "avif", "gif"];
const MODEL_EXT = { stl: "STL", "3mf": "3MF", obj: "OBJ" } as const;
const MB = 1024 * 1024;

export async function POST(req: Request) {
  const me = await getCurrentUser();
  if (!me || me.role !== "admin") return NextResponse.json({ error: "Acesso negado" }, { status: 403 });
  // Proteção CSRF: a requisição precisa vir do próprio site
  const origin = req.headers.get("origin");
  if (origin && new URL(origin).host !== req.headers.get("host")) return NextResponse.json({ error: "Origem inválida" }, { status: 403 });

  const form = await req.formData();
  const productId = String(form.get("productId") ?? "");
  const kind = String(form.get("kind") ?? "");
  const file = form.get("file");
  if (!(file instanceof File) || !file.size) return NextResponse.json({ error: "Nenhum arquivo enviado" }, { status: 400 });
  const [prod] = await db.select({ id: products.id }).from(products).where(eq(products.id, productId));
  if (!prod) return NextResponse.json({ error: "Produto não encontrado" }, { status: 404 });

  const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
  const safeName = file.name.replace(/[^\w.\-]+/g, "_").slice(-100);
  const buf = Buffer.from(await file.arrayBuffer());
  const rand = crypto.randomBytes(6).toString("hex");

  if (kind === "image") {
    if (!IMAGE_EXT.includes(ext)) return NextResponse.json({ error: "Formato de imagem não suportado" }, { status: 400 });
    if (file.size > 8 * MB) return NextResponse.json({ error: "Imagem acima de 8 MB" }, { status: 400 });
    const key = `products/${productId}/${rand}-${safeName}`;
    await putObject("public", key, buf, file.type || "image/" + ext);
    const [{ pos }] = await db.select({ pos: sql<number>`coalesce(max(position),0)::int` }).from(productImages).where(eq(productImages.productId, productId));
    const [img] = await db.insert(productImages).values({ productId, url: publicUrl(key), storageKey: key, position: pos + 1, alt: safeName }).returning();
    return NextResponse.json({ ok: true, image: img });
  }

  if (kind === "file") {
    const format = MODEL_EXT[ext as keyof typeof MODEL_EXT];
    if (!format) return NextResponse.json({ error: "Envie arquivos STL, 3MF ou OBJ" }, { status: 400 });
    if (file.size > 200 * MB) return NextResponse.json({ error: "Arquivo acima de 200 MB" }, { status: 400 });
    const key = `products/${productId}/${rand}-${safeName}`;
    await putObject("private", key, buf, "application/octet-stream");
    const [f] = await db.insert(productFiles).values({ productId, storageKey: key, filename: safeName, format, sizeBytes: file.size }).returning();
    return NextResponse.json({ ok: true, file: f });
  }

  if (kind === "preview") {
    if (ext !== "stl") return NextResponse.json({ error: "A prévia 3D deve ser um arquivo STL" }, { status: 400 });
    if (file.size > 15 * MB) return NextResponse.json({ error: "Prévia acima de 15 MB — use uma versão simplificada" }, { status: 400 });
    const key = `previews/${productId}/${rand}-${safeName}`;
    await putObject("public", key, buf, "model/stl");
    await db.update(products).set({ previewModelUrl: publicUrl(key) }).where(eq(products.id, productId));
    return NextResponse.json({ ok: true, url: publicUrl(key) });
  }
  return NextResponse.json({ error: "Tipo inválido" }, { status: 400 });
}
