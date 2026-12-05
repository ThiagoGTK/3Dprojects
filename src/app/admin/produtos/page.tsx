/** /admin/produtos — listagem com busca, filtro de status e ordenação. */
import Image from "next/image";
import Link from "next/link";
import { and, asc, desc, eq, ilike, or, sql, type SQL } from "drizzle-orm";
import { Pencil, Plus, Search } from "lucide-react";
import { db } from "@/db";
import { categories, products } from "@/db/schema";
import { formatPrice } from "@/lib/utils";

export const metadata = { title: "Produtos" };

export default async function AdminProducts({ searchParams }: { searchParams: Promise<{ q?: string; status?: string; ordem?: string; excluido?: string }> }) {
  const sp = await searchParams;
  const where: SQL[] = [];
  if (sp.q) where.push(or(ilike(products.title, `%${sp.q}%`), ilike(products.slug, `%${sp.q}%`))!);
  if (sp.status === "published" || sp.status === "draft") where.push(eq(products.status, sp.status));
  const order = sp.ordem === "vendas" ? desc(products.salesCount) : sp.ordem === "nome" ? asc(products.title) : desc(products.createdAt);
  const list = await db
    .select({
      id: products.id, title: products.title, slug: products.slug, priceCents: products.priceCents, status: products.status, salesCount: products.salesCount, ratingAvg: products.ratingAvg, featured: products.featured,
      category: categories.name,
      image: sql<string | null>`(select url from product_images pi where pi.product_id = "products"."id" order by position limit 1)`,
      files: sql<number>`(select count(*)::int from product_files pf where pf.product_id = "products"."id")`,
    })
    .from(products)
    .leftJoin(categories, eq(categories.id, products.categoryId))
    .where(where.length ? and(...where) : undefined)
    .orderBy(order);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Produtos <span className="text-base font-normal text-subtle">({list.length})</span></h1>
        <Link href="/admin/produtos/novo" className="btn-primary"><Plus className="size-4" /> Novo produto</Link>
      </div>
      {sp.excluido && <p className="rounded-xl border border-success/30 bg-success/10 p-3 text-sm text-green-300">Produto excluído.</p>}
      <form className="flex flex-wrap gap-2">
        <div className="relative min-w-60 flex-1"><Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-subtle" /><input name="q" defaultValue={sp.q} placeholder="Buscar por nome ou slug" className="input pl-9" /></div>
        <select name="status" defaultValue={sp.status ?? ""} className="input w-auto"><option value="">Todos os status</option><option value="published">Publicados</option><option value="draft">Rascunhos</option></select>
        <select name="ordem" defaultValue={sp.ordem ?? ""} className="input w-auto"><option value="">Mais recentes</option><option value="vendas">Mais vendidos</option><option value="nome">Nome (A-Z)</option></select>
        <button className="btn-outline">Filtrar</button>
      </form>
      <div className="card overflow-x-auto">
        <table className="w-full min-w-[760px] text-sm">
          <thead className="border-b border-line text-left text-xs text-subtle"><tr><th className="p-3 font-medium">Produto</th><th className="p-3 font-medium">Categoria</th><th className="p-3 font-medium">Preço</th><th className="p-3 font-medium">Vendas</th><th className="p-3 font-medium">Arquivos</th><th className="p-3 font-medium">Status</th><th className="p-3" /></tr></thead>
          <tbody>
            {list.map((p) => (
              <tr key={p.id} className="border-b border-line last:border-0 hover:bg-surface-2/50">
                <td className="p-3">
                  <div className="flex items-center gap-3">
                    <div className="relative size-12 shrink-0 overflow-hidden rounded-lg bg-surface-2">{p.image && <Image src={p.image} alt="" fill sizes="48px" className="object-cover" />}</div>
                    <div><Link href={`/admin/produtos/${p.id}`} className="font-medium hover:text-accent">{p.title}</Link><p className="text-xs text-subtle">/{p.slug}{p.featured && " · ★ destaque"}</p></div>
                  </div>
                </td>
                <td className="p-3 text-muted">{p.category ?? "—"}</td>
                <td className="p-3">{p.priceCents ? formatPrice(p.priceCents) : <span className="text-success">Grátis</span>}</td>
                <td className="p-3 tabular-nums">{p.salesCount}</td>
                <td className="p-3">{p.files > 0 ? p.files : <span className="text-amber-300">nenhum</span>}</td>
                <td className="p-3"><span className={`badge ${p.status === "published" ? "bg-success/15 text-green-300" : "bg-surface-3 text-muted"}`}>{p.status === "published" ? "Publicado" : "Rascunho"}</span></td>
                <td className="p-3 text-right"><Link href={`/admin/produtos/${p.id}`} className="btn-ghost btn-sm"><Pencil className="size-3.5" /> Editar</Link></td>
              </tr>
            ))}
            {list.length === 0 && <tr><td colSpan={7} className="p-10 text-center text-muted">Nenhum produto encontrado.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
