import "dotenv/config";
import { defineConfig } from "drizzle-kit";

// Configuração do drizzle-kit: gera os arquivos SQL de migração a partir de src/db/schema.ts
export default defineConfig({
  schema: "./src/db/schema.ts",
  out: "./drizzle",
  dialect: "postgresql",
  dbCredentials: { url: process.env.DATABASE_URL ?? "" },
});
