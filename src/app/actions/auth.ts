"use server";
/**
 * Server Actions de autenticação: cadastro, login, logout e recuperação de senha.
 * Todas validam os dados com Zod e aplicam limite de tentativas.
 */
import { and, eq, gt, isNull } from "drizzle-orm";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/db";
import { passwordResets, sessions, users } from "@/db/schema";
import { createSession, destroySession, hashPassword, randomToken, sha256, verifyPassword } from "@/lib/auth";
import { emailTemplates, sendEmail } from "@/lib/email";
import { rateLimit } from "@/lib/rate-limit";
import { siteUrl } from "@/lib/utils";
import type { FormState } from "@/components/ui/form-message";

const ip = async () => (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";

/** Só permite redirecionar para caminhos internos (evita "open redirect"). */
const safeNext = (n: FormDataEntryValue | null) => {
  const s = String(n ?? "");
  return s.startsWith("/") && !s.startsWith("//") ? s : "/conta";
};

const passwordRule = z
  .string()
  .min(8, "A senha deve ter pelo menos 8 caracteres.")
  .max(100)
  .regex(/[A-Za-z]/, "A senha deve conter letras.")
  .regex(/\d/, "A senha deve conter ao menos um número.");

const registerSchema = z
  .object({
    name: z.string().trim().min(2, "Informe seu nome.").max(80),
    email: z.string().trim().toLowerCase().email("E-mail inválido."),
    password: passwordRule,
    confirm: z.string(),
    terms: z.literal("on", { message: "Você precisa aceitar os termos de uso." }),
  })
  .refine((d) => d.password === d.confirm, { message: "As senhas não conferem.", path: ["confirm"] });

export async function registerAction(_: FormState, form: FormData): Promise<FormState> {
  if (!rateLimit(`register:${await ip()}`, 10, 60 * 60e3)) return { error: "Muitas tentativas. Tente novamente mais tarde." };
  const parsed = registerSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { name, email, password } = parsed.data;

  const [exists] = await db.select({ id: users.id }).from(users).where(eq(users.email, email)).limit(1);
  if (exists) return { error: "Já existe uma conta com este e-mail. Faça login ou recupere sua senha." };

  const [u] = await db.insert(users).values({ name, email, passwordHash: await hashPassword(password) }).returning();
  await createSession(u.id);
  await sendEmail(email, "Bem-vindo(a) à Forja3D!", emailTemplates.welcome(name));
  redirect(safeNext(form.get("next")));
}

export async function loginAction(_: FormState, form: FormData): Promise<FormState> {
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const password = String(form.get("password") ?? "");
  if (!email || !password) return { error: "Informe e-mail e senha." };
  if (!rateLimit(`login:${await ip()}:${email}`, 8, 15 * 60e3)) return { error: "Muitas tentativas de login. Aguarde 15 minutos." };

  const [u] = await db.select().from(users).where(eq(users.email, email)).limit(1);
  // Mensagem genérica: não revela se o e-mail existe
  if (!u || !(await verifyPassword(password, u.passwordHash))) return { error: "E-mail ou senha incorretos." };
  if (u.blocked) return { error: "Esta conta está bloqueada. Entre em contato com o suporte." };

  await createSession(u.id);
  const next = safeNext(form.get("next"));
  redirect(u.role === "admin" && next === "/conta" ? "/admin" : next);
}

export async function logoutAction() {
  await destroySession();
  redirect("/");
}

export async function forgotPasswordAction(_: FormState, form: FormData): Promise<FormState> {
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  if (!z.string().email().safeParse(email).success) return { error: "Informe um e-mail válido." };
  if (!rateLimit(`forgot:${await ip()}`, 5, 15 * 60e3)) return { error: "Muitas solicitações. Aguarde alguns minutos." };

  const [u] = await db.select().from(users).where(eq(users.email, email)).limit(1);
  if (u && !u.blocked) {
    const token = randomToken();
    await db.insert(passwordResets).values({ id: sha256(token), userId: u.id, expiresAt: new Date(Date.now() + 3600e3) });
    await sendEmail(u.email, "Redefinição de senha — Forja3D", emailTemplates.passwordReset(u.name, `${siteUrl()}/redefinir-senha?token=${token}`));
  }
  // Mesma resposta sempre (não revela se o e-mail está cadastrado)
  return { success: "Se o e-mail estiver cadastrado, você receberá um link para redefinir a senha em instantes." };
}

export async function resetPasswordAction(_: FormState, form: FormData): Promise<FormState> {
  const token = String(form.get("token") ?? "");
  const pw = passwordRule.safeParse(form.get("password"));
  if (!pw.success) return { error: pw.error.issues[0].message };
  if (form.get("password") !== form.get("confirm")) return { error: "As senhas não conferem." };

  const [r] = await db
    .select()
    .from(passwordResets)
    .where(and(eq(passwordResets.id, sha256(token)), isNull(passwordResets.usedAt), gt(passwordResets.expiresAt, new Date())))
    .limit(1);
  if (!r) return { error: "Link inválido ou expirado. Solicite uma nova recuperação de senha." };

  await db.transaction(async (tx) => {
    await tx.update(users).set({ passwordHash: await hashPassword(pw.data), updatedAt: new Date() }).where(eq(users.id, r.userId));
    await tx.update(passwordResets).set({ usedAt: new Date() }).where(eq(passwordResets.id, r.id));
    await tx.delete(sessions).where(eq(sessions.userId, r.userId)); // desconecta todos os dispositivos
  });
  await createSession(r.userId);
  redirect("/conta?senha=redefinida");
}
