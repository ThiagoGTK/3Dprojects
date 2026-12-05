"use server";
/** Ações da área "Minha conta": dados pessoais e troca de senha. */
import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/db";
import { users } from "@/db/schema";
import { hashPassword, requireUser, verifyPassword } from "@/lib/auth";
import type { FormState } from "@/components/ui/form-message";

const profileSchema = z.object({
  name: z.string().trim().min(2, "Informe seu nome.").max(80),
  email: z.string().trim().toLowerCase().email("E-mail inválido."),
  phone: z.string().trim().max(30).optional(),
  bio: z.string().trim().max(500).optional(),
});

export async function updateProfileAction(_: FormState, form: FormData): Promise<FormState> {
  const me = await requireUser();
  const p = profileSchema.safeParse(Object.fromEntries(form));
  if (!p.success) return { error: p.error.issues[0].message };
  if (p.data.email !== me.email) {
    const [other] = await db.select({ id: users.id }).from(users).where(eq(users.email, p.data.email));
    if (other) return { error: "Este e-mail já está em uso por outra conta." };
  }
  await db.update(users).set({ name: p.data.name, email: p.data.email, phone: p.data.phone || null, bio: p.data.bio || null, updatedAt: new Date() }).where(eq(users.id, me.id));
  revalidatePath("/", "layout");
  return { success: "Dados atualizados com sucesso." };
}

export async function changePasswordAction(_: FormState, form: FormData): Promise<FormState> {
  const me = await requireUser();
  const current = String(form.get("current") ?? "");
  const next = String(form.get("password") ?? "");
  if (next.length < 8 || !/\d/.test(next) || !/[A-Za-z]/.test(next)) return { error: "A nova senha precisa ter 8+ caracteres, com letras e números." };
  if (next !== form.get("confirm")) return { error: "As senhas não conferem." };
  const [u] = await db.select().from(users).where(eq(users.id, me.id));
  if (!(await verifyPassword(current, u.passwordHash))) return { error: "Senha atual incorreta." };
  await db.update(users).set({ passwordHash: await hashPassword(next), updatedAt: new Date() }).where(eq(users.id, me.id));
  return { success: "Senha alterada com sucesso." };
}
