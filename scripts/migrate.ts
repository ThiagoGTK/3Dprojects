/**
 * Aplica as migrações SQL da pasta ./drizzle no banco definido em DATABASE_URL.
 * Uso: npm run db:migrate
 */
import "dotenv/config";
import { drizzle } from "drizzle-orm/postgres-js";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import postgres from "postgres";

async function main() {
  const client = postgres(process.env.DATABASE_URL!, { max: 1 });
  await migrate(drizzle(client), { migrationsFolder: "./drizzle" });
  console.log("✔ Migrações aplicadas");
  await client.end();
}
main().catch((e) => {
  console.error(e);
  process.exit(1);
});
