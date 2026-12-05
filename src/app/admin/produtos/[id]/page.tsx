import Link from "next/link";
import { notFound } from "next/navigation";
import { asc, eq } from "drizzle-orm";
import { CheckCircle2, ExternalLink, Trash2 } from "lucide-react";
import { db } from "@/db";
import { categories, creators, productFiles, productImages, products } from "@/db/schema";
import { deleteProductByIdAction } from "@/app/actions/admin";
import { ActionButton } from "@/components/admin/action-button";
import { ProductForm } from "@/components/admin/product-form";
import { MediaManager } from "@/components/admin/media-manager";

export const metadata = { title: "Editar produto" };

export default async function EditProductPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ criado?: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const [p, cats, crs, sp] = await Promise.all([
    db.query.products.findFirst({ where: eq(products.id, id), with: { images: { orderBy: [asc(productImages.position)] }, files: { orderBy: [asc(productFiles.format)] } } }),
    db.select({ id: categories.id, name: categories.name }).from(categories).orderBy(asc(categories.position)),
    db.select({ id: creators.id, name: creators.name }).from(creators).orderBy(asc(creators.name)),
    searchParams,
  ]);
  if (!p) notFound();
  return (
    <div className="space-y-5">
      <Link href="/admin/produtos" className="text-sm text-muted hover:text-fg">← Produtos</Link>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">{p.title}</h1>
        <div className="flex gap-2">
          {p.status === "published" && <Link href={`/modelo/${p.slug}`} target="_blank" className="btn-outline btn-sm"><ExternalLink className="size-3.5" /> Ver na loja</Link>}
          <ActionButton action={deleteProductByIdAction.bind(null, p.id)} confirm={`Excluir definitivamente "${p.title}"? Os arquivos serão apagados e compradores perderão o acesso.`} className="btn-danger btn-sm"><Trash2 className="size-3.5" /> Excluir produto</ActionButton>
        </div>
      </div>
      {sp.criado && <p className="flex items-center gap-2 rounded-xl border border-success/30 bg-success/10 p-3 text-sm text-green-300"><CheckCircle2 className="size-4" /> Produto criado! Agora envie as imagens e os arquivos 3D abaixo e depois publique.</p>}
      <div className="grid gap-6 2xl:grid-cols-[1fr_440px]">
        <ProductForm product={p} categories={cats} creators={crs} />
        <MediaManager productId={p.id} images={p.images} files={p.files} previewUrl={p.previewModelUrl} />
      </div>
    </div>
  );
}
