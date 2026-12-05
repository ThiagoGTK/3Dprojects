/**
 * Popula o banco com DADOS DE DEMONSTRAÇÃO (fictícios):
 * categorias, criadores, 36 produtos com imagens e arquivos 3D reais (STL/3MF/OBJ),
 * usuários, avaliações, cupons e um histórico de pedidos para os gráficos do painel.
 *
 * Uso:  npm run db:seed            (só roda em banco vazio)
 *       npm run db:seed -- --reset (APAGA tudo e recria — cuidado em produção!)
 */
import "dotenv/config";
import fs from "node:fs";
import path from "node:path";
import bcrypt from "bcryptjs";
import { PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as s from "../src/db/schema";
import { builders, dimensionsMm, rng, to3MF, toOBJ, toPrintSpace, toSTL } from "./models/builders";
import { CATEGORIES, CREATORS, PRODUCTS } from "./models/catalog";

const client = postgres(process.env.DATABASE_URL!, { max: 1 });
const db = drizzle(client, { schema: s });
const rand = rng(2024);
const pick = <T,>(a: T[]) => a[Math.floor(rand() * a.length)];

/** Grava arquivo privado no mesmo storage usado pela aplicação (local ou S3). */
async function putPrivate(key: string, data: Buffer, type: string) {
  if (process.env.STORAGE_DRIVER === "s3") {
    const s3 = new S3Client({
      endpoint: process.env.S3_ENDPOINT, region: process.env.S3_REGION ?? "us-east-1", forcePathStyle: true,
      credentials: { accessKeyId: process.env.S3_ACCESS_KEY_ID!, secretAccessKey: process.env.S3_SECRET_ACCESS_KEY! },
    });
    await s3.send(new PutObjectCommand({ Bucket: process.env.S3_BUCKET_PRIVATE!, Key: key, Body: data, ContentType: type }));
    return;
  }
  const file = path.join(process.cwd(), "storage/private", key);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, data);
}

const REVIEW_TEXTS = [
  "Imprimiu perfeitamente de primeira na minha Bambu. Arquivo muito bem otimizado, sem nenhum erro de malha!",
  "Qualidade excelente. Os detalhes ficaram nítidos mesmo com camada de 0,2 mm. Recomendo demais.",
  "Comprei para dar de presente e fez o maior sucesso. As instruções de impressão ajudaram muito.",
  "Modelo lindo, mas precisei aumentar um pouco o brim. Fora isso, perfeito.",
  "Melhor arquivo que já comprei. O criador pensou em tudo, até nas tolerâncias de encaixe.",
  "Imprimi em PLA silk e ficou incrível na estante. Já estou de olho nos outros modelos desta loja.",
  "Download liberado na hora após o PIX. Experiência de compra muito tranquila.",
  "Muito bom! Encaixes precisos e nenhuma necessidade de lixar. Vale cada centavo.",
  "Ficou ótimo, só achei o tempo de impressão um pouco maior do que o informado.",
  "Arquivo leve, fatiou rápido e o resultado ficou profissional. Nota 10.",
  "Uso no meu trabalho e funciona muito bem. Já imprimi umas dez unidades.",
  "Meu filho adorou! Imprimiu sem suporte e as peças saíram lisinhas.",
];
const NAMES = ["Ana Souza", "Bruno Lima", "Carla Mendes", "Diego Rocha", "Elisa Martins", "Felipe Araújo", "Gabriela Nunes", "Henrique Costa", "Isabela Freitas", "João Pereira", "Larissa Gomes", "Marcos Vieira", "Natália Ribeiro", "Otávio Barros", "Paula Teixeira", "Rafael Duarte"];

async function main() {
  const reset = process.argv.includes("--reset");
  const [{ n }] = await db.select({ n: sql<number>`count(*)::int` }).from(s.users);
  if (n > 0 && !reset) {
    console.log("O banco já possui dados. Use `npm run db:seed -- --reset` para apagar e recriar.");
    return client.end();
  }
  if (reset) {
    await db.execute(sql`truncate table downloads, entitlements, order_items, orders, reviews, favorites, product_files, product_images, products, creators, categories, coupons, sessions, password_resets, users, newsletter_subscribers, contact_messages, email_log, payment_events restart identity cascade`);
  }

  console.log("→ Categorias e criadores");
  const cats = await db.insert(s.categories).values(CATEGORIES.map((c, i) => ({ ...c, position: i }))).returning();
  const crs = await db.insert(s.creators).values(CREATORS).returning();
  const catId = Object.fromEntries(cats.map((c) => [c.slug, c.id]));
  const crId = Object.fromEntries(crs.map((c) => [c.slug, c.id]));

  console.log("→ Usuários");
  // Em produção (site público), defina SEED_ADMIN_PASSWORD para NÃO usar a senha de demonstração,
  // que está publicada no README e daria acesso ao painel a qualquer pessoa.
  const adminPassword = process.env.SEED_ADMIN_PASSWORD || "Admin@123";
  const [admin] = await db.insert(s.users).values({ name: "Administrador", email: "admin@forja3d.com.br", passwordHash: await bcrypt.hash(adminPassword, 11), role: "admin" }).returning();
  const [customer] = await db.insert(s.users).values({ name: "Cliente Demonstração", email: "cliente@forja3d.com.br", passwordHash: await bcrypt.hash("Cliente@123", 11), phone: "(11) 99999-0000" }).returning();
  const fakeHash = await bcrypt.hash(`desativado-${Date.now()}`, 6); // contas fictícias sem login possível
  const reviewers = await db
    .insert(s.users)
    .values(NAMES.map((name) => ({ name, email: `${name.toLowerCase().normalize("NFD").replace(/[^a-z ]/g, "").replace(" ", ".")}@exemplo.com`, passwordHash: fakeHash, createdAt: new Date(Date.now() - rand() * 120 * 864e5) })))
    .returning();

  console.log("→ Produtos e arquivos 3D (pode levar alguns segundos)");
  const prods: (typeof s.products.$inferSelect)[] = [];
  for (const p of PRODUCTS) {
    const geo = toPrintSpace(builders[p.builder](1), p.heightMm);
    const [row] = await db
      .insert(s.products)
      .values({
        slug: p.slug, title: p.title, shortDescription: p.short, description: p.description,
        priceCents: Math.round(p.price * 100), compareAtPriceCents: p.compareAt ? Math.round(p.compareAt * 100) : null,
        categoryId: catId[p.category], creatorId: crId[p.creator], status: "published", featured: !!p.featured, tags: p.tags,
        material: p.material, layerHeight: p.layerHeight, infill: p.infill, supports: p.supports, printer: p.printer, printTime: p.printTime,
        dimensions: dimensionsMm(geo), piecesCount: p.pieces ?? 1, license: p.price === 0 ? "Uso pessoal — Creative Commons BY-NC" : "Uso pessoal",
        previewModelUrl: `/demo/models/${p.slug}.stl`, salesCount: p.sales,
        publishedAt: new Date(Date.now() - p.daysAgo * 864e5), createdAt: new Date(Date.now() - p.daysAgo * 864e5),
      })
      .returning();
    prods.push(row);
    await db.insert(s.productImages).values([1, 2, 3].map((i) => ({ productId: row.id, url: `/demo/images/${p.slug}-${i}.webp`, alt: `${p.title} — render ${i}`, position: i })));
    // Arquivos privados reais: STL, 3MF e OBJ
    const files = [
      { format: "STL" as const, ext: "stl", data: toSTL(geo), type: "model/stl" },
      { format: "3MF" as const, ext: "3mf", data: await to3MF(geo, p.title), type: "model/3mf" },
      { format: "OBJ" as const, ext: "obj", data: toOBJ(geo, p.slug), type: "model/obj" },
    ];
    for (const f of files) {
      const key = `products/${row.id}/${p.slug}.${f.ext}`;
      await putPrivate(key, f.data, f.type);
      await db.insert(s.productFiles).values({ productId: row.id, storageKey: key, filename: `${p.slug}.${f.ext}`, format: f.format, sizeBytes: f.data.length });
    }
    process.stdout.write(".");
  }
  console.log();

  console.log("→ Cupons");
  await db.insert(s.coupons).values([
    { code: "BEMVINDO10", type: "percent", value: 10, onePerUser: true },
    { code: "MAKER20", type: "percent", value: 20, minSubtotalCents: 5000, maxUses: 500 },
    { code: "DESCONTO5", type: "fixed", value: 500, minSubtotalCents: 2000 },
    { code: "BLACKFRIDAY", type: "percent", value: 30, active: false, expiresAt: new Date(Date.now() - 5 * 864e5) },
  ]);

  console.log("→ Histórico de pedidos de demonstração (para os gráficos)");
  const paid = prods.filter((p) => p.priceCents > 0);
  const owned = new Map<string, Set<string>>(); // usuário -> produtos
  for (let i = 0; i < 160; i++) {
    const u = pick(reviewers);
    const daysAgo = Math.floor(Math.pow(rand(), 1.4) * 90);
    const when = new Date(Date.now() - daysAgo * 864e5 - rand() * 864e5);
    const items = [...new Set(Array.from({ length: 1 + Math.floor(rand() * 3) }, () => pick(paid)))];
    const subtotal = items.reduce((t, p) => t + p.priceCents, 0);
    const discount = rand() < 0.15 ? Math.round(subtotal * 0.1) : 0;
    const status = rand() < 0.9 ? "paid" : pick(["pending", "failed", "cancelled"] as const);
    const [o] = await db
      .insert(s.orders)
      .values({ userId: u.id, status, subtotalCents: subtotal, discountCents: discount, totalCents: subtotal - discount, couponCode: discount ? "BEMVINDO10" : null, paymentProvider: "demo", paymentMethod: rand() < 0.6 ? "pix" : "credit_card", paidAt: status === "paid" ? when : null, createdAt: when, updatedAt: when })
      .returning();
    await db.insert(s.orderItems).values(items.map((p) => ({ orderId: o.id, productId: p.id, titleSnapshot: p.title, priceCents: p.priceCents })));
    if (status === "paid") {
      const set = owned.get(u.id) ?? new Set();
      for (const p of items) {
        if (set.has(p.id)) continue;
        set.add(p.id);
        await db.insert(s.entitlements).values({ userId: u.id, productId: p.id, orderId: o.id, source: "purchase", createdAt: when });
      }
      owned.set(u.id, set);
    }
  }
  // Downloads gratuitos também geram acesso (e permitem avaliar)
  for (const u of reviewers) for (const p of prods.filter((x) => x.priceCents === 0)) if (rand() < 0.35) {
    await db.insert(s.entitlements).values({ userId: u.id, productId: p.id, source: "free" }).onConflictDoNothing();
    owned.set(u.id, (owned.get(u.id) ?? new Set()).add(p.id));
  }

  // Pedidos do cliente de demonstração (para testar biblioteca e histórico)
  for (const slug of ["mecha-guardiao-rx7", "vaso-espiral-torcido"]) {
    const p = prods.find((x) => x.slug === slug)!;
    const [o] = await db.insert(s.orders).values({ userId: customer.id, status: "paid", subtotalCents: p.priceCents, totalCents: p.priceCents, paymentProvider: "demo", paymentMethod: "pix", paidAt: new Date(Date.now() - 3 * 864e5), createdAt: new Date(Date.now() - 3 * 864e5) }).returning();
    await db.insert(s.orderItems).values({ orderId: o.id, productId: p.id, titleSnapshot: p.title, priceCents: p.priceCents });
    await db.insert(s.entitlements).values({ userId: customer.id, productId: p.id, orderId: o.id, source: "purchase" });
  }
  await db.insert(s.entitlements).values({ userId: customer.id, productId: prods.find((x) => x.slug === "cubo-de-calibracao")!.id, source: "free" });

  console.log("→ Avaliações (somente de quem possui o produto)");
  for (const [userId, set] of owned) for (const pid of set) if (rand() < 0.55) {
    const r = rand() < 0.7 ? 5 : rand() < 0.8 ? 4 : 3;
    await db.insert(s.reviews).values({ userId, productId: pid, rating: r, comment: pick(REVIEW_TEXTS), createdAt: new Date(Date.now() - rand() * 60 * 864e5) }).onConflictDoNothing();
  }
  // Recalcula média e quantidade de avaliações de cada produto
  await db.execute(sql`update products p set rating_avg = coalesce(r.avg, 0), rating_count = coalesce(r.cnt, 0)
    from (select product_id, round(avg(rating)::numeric, 2) avg, count(*)::int cnt from reviews group by product_id) r where r.product_id = p.id`);

  await db.insert(s.newsletterSubscribers).values([{ email: "maker@exemplo.com" }, { email: "impressao@exemplo.com" }]);

  console.log(`\n✔ Seed concluído!
  Admin:   admin@forja3d.com.br / ${process.env.SEED_ADMIN_PASSWORD ? "(senha de SEED_ADMIN_PASSWORD)" : "Admin@123"}
  Cliente: cliente@forja3d.com.br / Cliente@123
  (troque essas senhas antes de publicar o site)`);
  void admin;
  await client.end();
}

main().catch(async (e) => {
  console.error(e);
  await client.end();
  process.exit(1);
});
