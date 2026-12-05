"use server";
/** Ações de engajamento: favoritos, avaliações, newsletter, contato e downloads gratuitos. */
import { and, eq, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/db";
import { contactMessages, entitlements, favorites, newsletterSubscribers, products, reviews } from "@/db/schema";
import { getCurrentUser, requireUser } from "@/lib/auth";
import { hasEntitlement } from "@/lib/queries";
import { rateLimit } from "@/lib/rate-limit";
import type { FormState } from "@/components/ui/form-message";

/** Liga/desliga favorito. Retorna o novo estado, ou "login" se não estiver logado. */
export async function toggleFavoriteAction(productId: string): Promise<{ favorited?: boolean; login?: boolean }> {
  const me = await getCurrentUser();
  if (!me) return { login: true };
  const where = and(eq(favorites.userId, me.id), eq(favorites.productId, productId));
  const [exists] = await db.select().from(favorites).where(where).limit(1);
  if (exists) await db.delete(favorites).where(where);
  else await db.insert(favorites).values({ userId: me.id, productId }).onConflictDoNothing();
  revalidatePath("/conta/favoritos");
  return { favorited: !exists };
}

/** Recalcula média e contagem de avaliações do produto. */
async function refreshRating(productId: string) {
  await db
    .update(products)
    .set({
      ratingAvg: sql`coalesce((select round(avg(rating)::numeric, 2) from reviews where product_id = ${productId}), 0)`,
      ratingCount: sql`(select count(*)::int from reviews where product_id = ${productId})`,
    })
    .where(eq(products.id, productId));
}

const reviewSchema = z.object({
  productId: z.string().uuid(),
  rating: z.coerce.number().int().min(1, "Escolha de 1 a 5 estrelas.").max(5),
  comment: z.string().trim().min(5, "Escreva um comentário com pelo menos 5 caracteres.").max(1500),
});

/** Avaliação: somente quem comprou/baixou o produto pode avaliar (1 avaliação por pessoa, editável). */
export async function submitReviewAction(_: FormState, form: FormData): Promise<FormState> {
  const me = await getCurrentUser();
  if (!me) return { error: "Faça login para avaliar." };
  const p = reviewSchema.safeParse(Object.fromEntries(form));
  if (!p.success) return { error: p.error.issues[0].message };
  if (!(await hasEntitlement(me.id, p.data.productId))) return { error: "Apenas compradores deste modelo podem avaliá-lo." };
  await db
    .insert(reviews)
    .values({ userId: me.id, productId: p.data.productId, rating: p.data.rating, comment: p.data.comment })
    .onConflictDoUpdate({ target: [reviews.userId, reviews.productId], set: { rating: p.data.rating, comment: p.data.comment, createdAt: new Date() } });
  await refreshRating(p.data.productId);
  const [prod] = await db.select({ slug: products.slug }).from(products).where(eq(products.id, p.data.productId));
  revalidatePath(`/modelo/${prod.slug}`);
  return { success: "Obrigado! Sua avaliação foi publicada." };
}

export async function deleteMyReviewAction(productId: string) {
  const me = await requireUser();
  await db.delete(reviews).where(and(eq(reviews.userId, me.id), eq(reviews.productId, productId)));
  await refreshRating(productId);
  const [prod] = await db.select({ slug: products.slug }).from(products).where(eq(products.id, productId));
  revalidatePath(`/modelo/${prod.slug}`);
}

export async function subscribeNewsletterAction(_: FormState, form: FormData): Promise<FormState> {
  const email = z.string().trim().toLowerCase().email().safeParse(form.get("email"));
  if (!email.success) return { error: "Informe um e-mail válido." };
  if (!rateLimit(`news:${email.data}`, 3, 3600e3)) return { error: "Tente novamente mais tarde." };
  await db.insert(newsletterSubscribers).values({ email: email.data }).onConflictDoNothing();
  return { success: "Inscrição confirmada! Você receberá novidades e cupons exclusivos." };
}

const contactSchema = z.object({
  name: z.string().trim().min(2, "Informe seu nome.").max(80),
  email: z.string().trim().email("E-mail inválido."),
  subject: z.string().trim().min(3, "Informe o assunto.").max(120),
  message: z.string().trim().min(10, "Escreva uma mensagem com pelo menos 10 caracteres.").max(4000),
});
export async function sendContactAction(_: FormState, form: FormData): Promise<FormState> {
  const p = contactSchema.safeParse(Object.fromEntries(form));
  if (!p.success) return { error: p.error.issues[0].message };
  if (!rateLimit(`contact:${p.data.email}`, 3, 3600e3)) return { error: "Você já enviou mensagens recentemente. Aguarde um pouco." };
  await db.insert(contactMessages).values(p.data);
  return { success: "Mensagem enviada! Respondemos em até 1 dia útil." };
}

/** "Baixar grátis": adiciona um produto gratuito à biblioteca do usuário. */
export async function claimFreeAction(form: FormData) {
  const productId = String(form.get("productId"));
  const [p] = await db.select().from(products).where(and(eq(products.id, productId), eq(products.status, "published")));
  if (!p) redirect("/modelos");
  const me = await requireUser(`/modelo/${p.slug}`);
  if (p.priceCents !== 0) redirect(`/modelo/${p.slug}`);
  const inserted = await db.insert(entitlements).values({ userId: me.id, productId, source: "free" }).onConflictDoNothing().returning();
  if (inserted.length) await db.update(products).set({ salesCount: sql`${products.salesCount} + 1` }).where(eq(products.id, productId));
  redirect(`/conta/biblioteca?adicionado=${p.slug}`);
}
