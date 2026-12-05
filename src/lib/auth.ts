/**
 * Autenticação baseada em sessão (cookie httpOnly + tabela `sessions`).
 *
 * Fluxo:
 *  1. No login geramos um token aleatório de 32 bytes.
 *  2. O token vai para o cookie do navegador; no banco salvamos só o SHA-256 dele
 *     (se o banco vazar, os tokens não podem ser reutilizados).
 *  3. A cada requisição, lemos o cookie, calculamos o hash e buscamos a sessão.
 */
import "server-only";
import bcrypt from "bcryptjs";
import crypto from "node:crypto";
import { and, eq, gt } from "drizzle-orm";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { db } from "@/db";
import { sessions, users } from "@/db/schema";

export const SESSION_COOKIE = "f3d_session";
const SESSION_DAYS = 30;

export const hashPassword = (pw: string) => bcrypt.hash(pw, 11);
export const verifyPassword = (pw: string, hash: string) => bcrypt.compare(pw, hash);

export const sha256 = (s: string) => crypto.createHash("sha256").update(s).digest("hex");
export const randomToken = () => crypto.randomBytes(32).toString("base64url");

/** Cria a sessão no banco e grava o cookie. */
export async function createSession(userId: string) {
  const token = randomToken();
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 864e5);
  const ua = (await headers()).get("user-agent")?.slice(0, 250) ?? null;
  await db.insert(sessions).values({ id: sha256(token), userId, expiresAt, userAgent: ua });
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true, // inacessível via JavaScript (protege contra XSS)
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax", // protege contra CSRF em requisições de outros sites
    path: "/",
    expires: expiresAt,
  });
}

/** Encerra a sessão atual (logout). */
export async function destroySession() {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) await db.delete(sessions).where(eq(sessions.id, sha256(token)));
  jar.delete(SESSION_COOKIE);
}

export type SessionUser = { id: string; name: string; email: string; role: "customer" | "admin"; phone: string | null };

/**
 * Retorna o usuário logado (ou null). `cache` evita consultar o banco várias vezes
 * na mesma requisição (header, página e componentes chamam esta função).
 */
export const getCurrentUser = cache(async (): Promise<SessionUser | null> => {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const rows = await db
    .select({ id: users.id, name: users.name, email: users.email, role: users.role, phone: users.phone, blocked: users.blocked })
    .from(sessions)
    .innerJoin(users, eq(users.id, sessions.userId))
    .where(and(eq(sessions.id, sha256(token)), gt(sessions.expiresAt, new Date())))
    .limit(1);
  const u = rows[0];
  if (!u || u.blocked) return null;
  return { id: u.id, name: u.name, email: u.email, role: u.role, phone: u.phone };
});

/** Exige login: redireciona para /entrar (voltando para `next` depois). */
export async function requireUser(next = "/conta") {
  const u = await getCurrentUser();
  if (!u) redirect(`/entrar?next=${encodeURIComponent(next)}`);
  return u;
}

/** Exige perfil de administrador. Use em TODA página e ação do painel. */
export async function requireAdmin() {
  const u = await getCurrentUser();
  if (!u) redirect("/entrar?next=/admin");
  if (u.role !== "admin") redirect("/");
  return u;
}
