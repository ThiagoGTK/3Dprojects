"use server";
/**
 * Server Actions do PAINEL ADMINISTRATIVO.
 * Regra de ouro: TODA ação começa com `await requireAdmin()` — a proteção não pode
 * depender só do layout, pois Server Actions podem ser chamadas diretamente.
 */
import { and, eq, ne } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/db";
import { categories, contactMessages, coupons, creators, entitlements, orders, productFiles, productImages, products, reviews, sessions, users } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";
import { markOrderPaid, revokeOrder } from "@/lib/orders";
import { deleteObject } from "@/lib/storage";
import { parsePriceToCents, slugify } from "@/lib/utils";
import type { FormState } from "@/components/ui/form-message";

const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const optional = (f: FormData, k: string) => str(f, k) || null;

/* ============================ PRODUTOS ============================ */
const productSchema = z.object({
  title: z.string().min(3, "Informe o nome do produto (mín. 3 caracteres).").max(120),
  slug: z.string().regex(/^[a-z0-9-]+$/, "Slug inválido: use letras minúsculas, números e hífen."),
  shortDescription: z.string().max(200, "Resumo com no máximo 200 caracteres."),
  description: z.string().max(10000),
});

function readProductForm(f: FormData) {
  const title = str(f, "title");
  const tags = str(f, "tags").split(",").map((t) => t.trim().toLowerCase()).filter(Boolean).slice(0, 15);
  return {
    title,
    slug: slugify(str(f, "slug") || title),
    shortDescription: str(f, "shortDescription"),
    description: str(f, "description"),
    priceCents: f.get("isFree") === "on" ? 0 : parsePriceToCents(str(f, "price")),
    compareAtPriceCents: parsePriceToCents(str(f, "compareAt")) || null,
    categoryId: optional(f, "categoryId"),
    creatorId: optional(f, "creatorId"),
    status: (str(f, "status") === "published" ? "published" : "draft") as "published" | "draft",
    featured: f.get("featured") === "on",
    tags,
    material: optional(f, "material"),
    layerHeight: optional(f, "layerHeight"),
    infill: optional(f, "infill"),
    supports: f.get("supports") === "on",
    printer: optional(f, "printer"),
    printTime: optional(f, "printTime"),
    dimensions: optional(f, "dimensions"),
    piecesCount: Math.max(1, Number(str(f, "piecesCount")) || 1),
    license: str(f, "license") || "Uso pessoal",
  };
}

export async function saveProductAction(_: FormState, f: FormData): Promise<FormState> {
  await requireAdmin();
  const id = optional(f, "id");
  const data = readProductForm(f);
  const v = productSchema.safeParse(data);
  if (!v.success) return { error: v.error.issues[0].message };
  if (f.get("isFree") !== "on" && data.priceCents === 0) return { error: "Informe o preço ou marque o produto como gratuito." };

  const [dup] = await db.select({ id: products.id }).from(products).where(id ? and(eq(products.slug, data.slug), ne(products.id, id)) : eq(products.slug, data.slug));
  if (dup) return { error: "Já existe um produto com este slug (endereço). Altere o slug." };

  if (id) {
    const [cur] = await db.select({ publishedAt: products.publishedAt }).from(products).where(eq(products.id, id));
    await db.update(products).set({ ...data, updatedAt: new Date(), publishedAt: data.status === "published" ? cur?.publishedAt ?? new Date() : cur?.publishedAt }).where(eq(products.id, id));
    revalidatePath("/", "layout");
    return { success: "Produto salvo com sucesso." };
  }
  const [created] = await db.insert(products).values({ ...data, publishedAt: data.status === "published" ? new Date() : null }).returning();
  revalidatePath("/", "layout");
  redirect(`/admin/produtos/${created.id}?criado=1`);
}

export async function deleteProductAction(f: FormData) {
  await requireAdmin();
  const id = str(f, "id");
  const [files, imgs] = await Promise.all([
    db.select().from(productFiles).where(eq(productFiles.productId, id)),
    db.select().from(productImages).where(eq(productImages.productId, id)),
  ]);
  await db.delete(products).where(eq(products.id, id)); // cascata remove imagens, arquivos, avaliações...
  // Remove os arquivos físicos do storage
  await Promise.all([...files.map((x) => deleteObject("private", x.storageKey)), ...imgs.filter((i) => i.storageKey).map((i) => deleteObject("public", i.storageKey!))]);
  revalidatePath("/", "layout");
  redirect("/admin/produtos?excluido=1");
}

export async function deleteImageAction(imageId: string) {
  await requireAdmin();
  const [img] = await db.delete(productImages).where(eq(productImages.id, imageId)).returning();
  if (img?.storageKey) await deleteObject("public", img.storageKey);
  revalidatePath("/", "layout");
}

/** Move a imagem para a primeira posição (vira a capa). */
export async function setCoverImageAction(imageId: string) {
  await requireAdmin();
  const [img] = await db.select().from(productImages).where(eq(productImages.id, imageId));
  if (!img) return;
  const all = await db.select().from(productImages).where(eq(productImages.productId, img.productId));
  const ordered = [img, ...all.filter((i) => i.id !== img.id).sort((a, b) => a.position - b.position)];
  await Promise.all(ordered.map((i, idx) => db.update(productImages).set({ position: idx + 1 }).where(eq(productImages.id, i.id))));
  revalidatePath("/", "layout");
}

export async function deleteFileAction(fileId: string) {
  await requireAdmin();
  const [file] = await db.delete(productFiles).where(eq(productFiles.id, fileId)).returning();
  if (file) await deleteObject("private", file.storageKey);
  revalidatePath("/", "layout");
}

export async function removePreviewAction(productId: string) {
  await requireAdmin();
  await db.update(products).set({ previewModelUrl: null }).where(eq(products.id, productId));
  revalidatePath("/", "layout");
}

/* ============================ CATEGORIAS ============================ */
export async function saveCategoryAction(_: FormState, f: FormData): Promise<FormState> {
  await requireAdmin();
  const id = optional(f, "id");
  const name = str(f, "name");
  if (name.length < 2) return { error: "Informe o nome da categoria." };
  const values = { name, slug: slugify(str(f, "slug") || name), description: optional(f, "description"), icon: optional(f, "icon"), featured: f.get("featured") === "on", position: Number(str(f, "position")) || 0 };
  const [dup] = await db.select({ id: categories.id }).from(categories).where(id ? and(eq(categories.slug, values.slug), ne(categories.id, id)) : eq(categories.slug, values.slug));
  if (dup) return { error: "Já existe uma categoria com este slug." };
  if (id) await db.update(categories).set(values).where(eq(categories.id, id));
  else await db.insert(categories).values(values);
  revalidatePath("/", "layout");
  return { success: id ? "Categoria atualizada." : "Categoria criada." };
}

export async function deleteCategoryAction(id: string) {
  await requireAdmin();
  await db.delete(categories).where(eq(categories.id, id)); // produtos ficam "sem categoria"
  revalidatePath("/", "layout");
}

/* ============================ CRIADORES ============================ */
export async function saveCreatorAction(_: FormState, f: FormData): Promise<FormState> {
  await requireAdmin();
  const id = optional(f, "id");
  const name = str(f, "name");
  if (name.length < 2) return { error: "Informe o nome do criador." };
  const values = { name, slug: slugify(str(f, "slug") || name), bio: optional(f, "bio"), location: optional(f, "location"), avatarColor: /^#[0-9a-f]{6}$/i.test(str(f, "avatarColor")) ? str(f, "avatarColor") : "#7c3aed" };
  const [dup] = await db.select({ id: creators.id }).from(creators).where(id ? and(eq(creators.slug, values.slug), ne(creators.id, id)) : eq(creators.slug, values.slug));
  if (dup) return { error: "Já existe um criador com este slug." };
  if (id) await db.update(creators).set(values).where(eq(creators.id, id));
  else await db.insert(creators).values(values);
  revalidatePath("/", "layout");
  return { success: id ? "Criador atualizado." : "Criador cadastrado." };
}

export async function deleteCreatorAction(id: string) {
  await requireAdmin();
  await db.delete(creators).where(eq(creators.id, id));
  revalidatePath("/", "layout");
}

/* ============================ CUPONS ============================ */
export async function saveCouponAction(_: FormState, f: FormData): Promise<FormState> {
  await requireAdmin();
  const id = optional(f, "id");
  const code = str(f, "code").toUpperCase().replace(/\s/g, "");
  if (!/^[A-Z0-9_-]{3,30}$/.test(code)) return { error: "Código inválido (3 a 30 letras/números, sem espaços)." };
  const type = str(f, "type") === "fixed" ? "fixed" : "percent";
  const value = type === "percent" ? Math.round(Number(str(f, "value").replace(",", "."))) : parsePriceToCents(str(f, "value"));
  if (!value || value <= 0 || (type === "percent" && value > 100)) return { error: "Valor do desconto inválido." };
  const date = (k: string) => (str(f, k) ? new Date(`${str(f, k)}T23:59:59-03:00`) : null);
  const values = {
    code, type: type as "percent" | "fixed", value,
    minSubtotalCents: parsePriceToCents(str(f, "minSubtotal")),
    maxUses: str(f, "maxUses") ? Math.max(1, Number(str(f, "maxUses"))) : null,
    onePerUser: f.get("onePerUser") === "on",
    active: f.get("active") === "on",
    startsAt: str(f, "startsAt") ? new Date(`${str(f, "startsAt")}T00:00:00-03:00`) : null,
    expiresAt: date("expiresAt"),
  };
  const [dup] = await db.select({ id: coupons.id }).from(coupons).where(id ? and(eq(coupons.code, code), ne(coupons.id, id)) : eq(coupons.code, code));
  if (dup) return { error: "Já existe um cupom com este código." };
  if (id) await db.update(coupons).set(values).where(eq(coupons.id, id));
  else await db.insert(coupons).values(values);
  revalidatePath("/admin/cupons");
  return { success: id ? "Cupom atualizado." : "Cupom criado." };
}

export async function toggleCouponAction(id: string, active: boolean) {
  await requireAdmin();
  await db.update(coupons).set({ active }).where(eq(coupons.id, id));
  revalidatePath("/admin/cupons");
}
export async function deleteCouponAction(id: string) {
  await requireAdmin();
  await db.delete(coupons).where(eq(coupons.id, id));
  revalidatePath("/admin/cupons");
}

/* ============================ USUÁRIOS ============================ */
export async function setUserRoleAction(userId: string, role: "admin" | "customer") {
  const me = await requireAdmin();
  if (userId === me.id) return; // evita o admin remover o próprio acesso
  await db.update(users).set({ role, updatedAt: new Date() }).where(eq(users.id, userId));
  revalidatePath("/admin/usuarios");
}
export async function setUserBlockedAction(userId: string, blocked: boolean) {
  const me = await requireAdmin();
  if (userId === me.id) return;
  await db.update(users).set({ blocked, updatedAt: new Date() }).where(eq(users.id, userId));
  if (blocked) await db.delete(sessions).where(eq(sessions.userId, userId)); // desconecta na hora
  revalidatePath("/admin/usuarios");
}
/** Libera manualmente um produto para um usuário (ex.: brinde, suporte). */
export async function grantProductAction(_: FormState, f: FormData): Promise<FormState> {
  await requireAdmin();
  const userId = str(f, "userId");
  const productId = str(f, "productId");
  if (!productId) return { error: "Selecione um produto." };
  const r = await db.insert(entitlements).values({ userId, productId, source: "admin" }).onConflictDoNothing().returning();
  revalidatePath(`/admin/usuarios/${userId}`);
  return r.length ? { success: "Produto liberado na biblioteca do usuário." } : { error: "O usuário já possui este produto." };
}
export async function revokeEntitlementAction(id: string, userId: string) {
  await requireAdmin();
  await db.delete(entitlements).where(eq(entitlements.id, id));
  revalidatePath(`/admin/usuarios/${userId}`);
}

/* ============================ PEDIDOS ============================ */
/**
 * Confirmação MANUAL de pagamento — para quando o valor foi recebido fora do gateway
 * (ex.: PIX direto na conta da empresa). Fica registrada como provider "manual".
 */
export async function confirmOrderManuallyAction(orderId: string) {
  const admin = await requireAdmin();
  await markOrderPaid(orderId, { provider: "manual", method: "manual", detail: `confirmado por ${admin.email}` });
  revalidatePath("/admin/pedidos");
  revalidatePath(`/admin/pedidos/${orderId}`);
}
export async function cancelOrderAction(orderId: string) {
  await requireAdmin();
  await db.update(orders).set({ status: "cancelled", updatedAt: new Date() }).where(and(eq(orders.id, orderId), eq(orders.status, "pending")));
  revalidatePath(`/admin/pedidos/${orderId}`);
}
/** Marca como reembolsado e remove o acesso. O estorno financeiro deve ser feito no painel do Mercado Pago. */
export async function refundOrderAction(orderId: string) {
  await requireAdmin();
  await revokeOrder(orderId);
  revalidatePath(`/admin/pedidos/${orderId}`);
}

/* ============================ MODERAÇÃO ============================ */
export async function deleteReviewAction(reviewId: string) {
  await requireAdmin();
  const [r] = await db.delete(reviews).where(eq(reviews.id, reviewId)).returning();
  if (r) {
    const { sql } = await import("drizzle-orm");
    await db.update(products).set({
      ratingAvg: sql`coalesce((select round(avg(rating)::numeric, 2) from reviews where product_id = ${r.productId}), 0)`,
      ratingCount: sql`(select count(*)::int from reviews where product_id = ${r.productId})`,
    }).where(eq(products.id, r.productId));
  }
  revalidatePath("/admin/avaliacoes");
}
export async function markMessageReadAction(id: string, read: boolean) {
  await requireAdmin();
  await db.update(contactMessages).set({ read }).where(eq(contactMessages.id, id));
  revalidatePath("/admin/mensagens");
}

/** Variante para uso com botão de confirmação (recebe só o id). */
export async function deleteProductByIdAction(id: string) {
  const f = new FormData();
  f.set("id", id);
  return deleteProductAction(f);
}
