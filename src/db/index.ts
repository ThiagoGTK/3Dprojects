/**
 * Conexão com o PostgreSQL (driver "postgres" / postgres-js) + Drizzle ORM.
 *
 * Em desenvolvimento o Next recarrega módulos a cada alteração; guardamos o cliente
 * em `globalThis` para não abrir uma nova conexão a cada recarga.
 */
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

const globalForDb = globalThis as unknown as { pgClient?: ReturnType<typeof postgres> };

const url = process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL não configurada. Copie .env.example para .env.");

const client =
  globalForDb.pgClient ??
  postgres(url, {
    max: 10,
    // Supabase (pooler na porta 6543) não suporta prepared statements
    prepare: !url.includes(":6543"),
  });

if (process.env.NODE_ENV !== "production") globalForDb.pgClient = client;

export const db = drizzle(client, { schema });
export { schema };
