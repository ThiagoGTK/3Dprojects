import { asc } from "drizzle-orm";
import Link from "next/link";
import { db } from "@/db";
import { categories, creators } from "@/db/schema";
import { ProductForm } from "@/components/admin/product-form";

export const metadata = { title: "Novo produto" };

export default async function NewProductPage() {
  const [cats, crs] = await Promise.all([db.select({ id: categories.id, name: categories.name }).from(categories).orderBy(asc(categories.position)), db.select({ id: creators.id, name: creators.name }).from(creators).orderBy(asc(creators.name))]);
  return (
    <div className="space-y-5">
      <Link href="/admin/produtos" className="text-sm text-muted hover:text-fg">← Produtos</Link>
      <h1 className="text-2xl font-bold">Novo produto</h1>
      <p className="text-sm text-muted">Preencha os dados e salve. Na próxima etapa você envia as imagens e os arquivos STL/3MF/OBJ.</p>
      <ProductForm categories={cats} creators={crs} />
    </div>
  );
}
