/** /sitemap.xml — gerado dinamicamente com todos os produtos, categorias e criadores (SEO). */
import type { MetadataRoute } from "next";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { categories, creators, products } from "@/db/schema";
import { siteUrl } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteUrl();
  const [prods, cats, crs] = await Promise.all([
    db.select({ slug: products.slug, updatedAt: products.updatedAt }).from(products).where(eq(products.status, "published")),
    db.select({ slug: categories.slug }).from(categories),
    db.select({ slug: creators.slug }).from(creators),
  ]);
  return [
    { url: base, changeFrequency: "daily", priority: 1 },
    { url: `${base}/modelos`, changeFrequency: "daily", priority: 0.9 },
    { url: `${base}/categorias`, priority: 0.7 },
    { url: `${base}/criadores`, priority: 0.6 },
    ...["sobre", "ajuda", "contato", "termos", "privacidade"].map((p) => ({ url: `${base}/${p}`, priority: 0.3 })),
    ...cats.map((c) => ({ url: `${base}/categorias/${c.slug}`, changeFrequency: "weekly" as const, priority: 0.7 })),
    ...crs.map((c) => ({ url: `${base}/criadores/${c.slug}`, priority: 0.5 })),
    ...prods.map((p) => ({ url: `${base}/modelo/${p.slug}`, lastModified: p.updatedAt, changeFrequency: "weekly" as const, priority: 0.8 })),
  ];
}
