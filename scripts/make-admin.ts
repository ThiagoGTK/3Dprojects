/**
 * Promove um usuário existente a ADMINISTRADOR.
 * Uso: npm run make-admin -- email@exemplo.com
 */
import "dotenv/config";
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { users } from "../src/db/schema";

async function main() {
  const email = process.argv[2]?.toLowerCase();
  if (!email) throw new Error("Informe o e-mail: npm run make-admin -- email@exemplo.com");
  const client = postgres(process.env.DATABASE_URL!, { max: 1 });
  const rows = await drizzle(client).update(users).set({ role: "admin" }).where(eq(users.email, email)).returning({ id: users.id });
  console.log(rows.length ? `✔ ${email} agora é administrador.` : `Usuário ${email} não encontrado (crie a conta pelo site primeiro).`);
  await client.end();
}
main().catch((e) => { console.error(e.message); process.exit(1); });
