"use client";
/** Formulário de cadastro/edição de produto (dados, preço, impressão e SEO). */
import { useActionState, useState } from "react";
import { saveProductAction } from "@/app/actions/admin";
import { FormMessage } from "@/components/ui/form-message";
import { SubmitButton } from "@/components/ui/submit-button";
import { slugify } from "@/lib/utils";

type Opt = { id: string; name: string };
export type ProductFormData = {
  id?: string; title: string; slug: string; shortDescription: string; description: string; priceCents: number; compareAtPriceCents: number | null;
  categoryId: string | null; creatorId: string | null; status: "draft" | "published"; featured: boolean; tags: string[];
  material: string | null; layerHeight: string | null; infill: string | null; supports: boolean; printer: string | null; printTime: string | null; dimensions: string | null; piecesCount: number; license: string;
};
const cents = (c: number | null) => (c ? (c / 100).toFixed(2).replace(".", ",") : "");

export function ProductForm({ product, categories, creators }: { product?: ProductFormData; categories: Opt[]; creators: Opt[] }) {
  const [state, action] = useActionState(saveProductAction, undefined);
  const [title, setTitle] = useState(product?.title ?? "");
  const [slug, setSlug] = useState(product?.slug ?? "");
  const [slugTouched, setSlugTouched] = useState(!!product);
  const [free, setFree] = useState(product ? product.priceCents === 0 : false);
  const field = "space-y-1";

  return (
    <form action={action} className="space-y-6">
      {product?.id && <input type="hidden" name="id" value={product.id} />}
      <section className="card space-y-4 p-6">
        <h2 className="font-semibold">Informações principais</h2>
        <div className="grid gap-4 md:grid-cols-2">
          <div className={field}><label className="label" htmlFor="title">Nome do produto *</label>
            <input id="title" name="title" required value={title} onChange={(e) => { setTitle(e.target.value); if (!slugTouched) setSlug(slugify(e.target.value)); }} className="input" /></div>
          <div className={field}><label className="label" htmlFor="slug">Endereço (slug) *</label>
            <div className="flex items-center rounded-xl border border-line bg-surface-2 pl-3 text-sm text-subtle focus-within:border-primary">/modelo/<input id="slug" name="slug" value={slug} onChange={(e) => { setSlug(slugify(e.target.value)); setSlugTouched(true); }} className="w-full bg-transparent px-1 py-2.5 text-fg outline-none" /></div></div>
        </div>
        <div className={field}><label className="label" htmlFor="shortDescription">Resumo (aparece nos resultados de busca e no Google)</label>
          <input id="shortDescription" name="shortDescription" maxLength={200} defaultValue={product?.shortDescription} className="input" /></div>
        <div className={field}><label className="label" htmlFor="description">Descrição detalhada (separe parágrafos com uma linha em branco)</label>
          <textarea id="description" name="description" rows={7} defaultValue={product?.description} className="input" /></div>
        <div className="grid gap-4 md:grid-cols-3">
          <div className={field}><label className="label" htmlFor="categoryId">Categoria</label>
            <select id="categoryId" name="categoryId" defaultValue={product?.categoryId ?? ""} className="input"><option value="">— Sem categoria —</option>{categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
          <div className={field}><label className="label" htmlFor="creatorId">Criador</label>
            <select id="creatorId" name="creatorId" defaultValue={product?.creatorId ?? ""} className="input"><option value="">— Nenhum —</option>{creators.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
          <div className={field}><label className="label" htmlFor="tags">Tags (separadas por vírgula)</label>
            <input id="tags" name="tags" defaultValue={product?.tags.join(", ")} placeholder="vaso, decoração, espiral" className="input" /></div>
        </div>
      </section>

      <section className="card space-y-4 p-6">
        <h2 className="font-semibold">Preço e publicação</h2>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="isFree" checked={free} onChange={(e) => setFree(e.target.checked)} className="size-4 accent-[var(--color-primary)]" /> Produto gratuito</label>
        <div className="grid gap-4 md:grid-cols-4">
          <div className={field}><label className="label" htmlFor="price">Preço (R$)</label><input id="price" name="price" inputMode="decimal" disabled={free} defaultValue={cents(product?.priceCents ?? null)} placeholder="19,90" className="input" /></div>
          <div className={field}><label className="label" htmlFor="compareAt">Preço “de” (opcional)</label><input id="compareAt" name="compareAt" inputMode="decimal" disabled={free} defaultValue={cents(product?.compareAtPriceCents ?? null)} placeholder="29,90" className="input" /></div>
          <div className={field}><label className="label" htmlFor="status">Status</label><select id="status" name="status" defaultValue={product?.status ?? "draft"} className="input"><option value="draft">Rascunho (oculto)</option><option value="published">Publicado</option></select></div>
          <div className={field}><label className="label" htmlFor="license">Licença</label><input id="license" name="license" defaultValue={product?.license ?? "Uso pessoal"} className="input" /></div>
        </div>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="featured" defaultChecked={product?.featured} className="size-4 accent-[var(--color-primary)]" /> Destacar na vitrine</label>
      </section>

      <section className="card space-y-4 p-6">
        <h2 className="font-semibold">Informações de impressão</h2>
        <div className="grid gap-4 md:grid-cols-4">
          {[["material", "Material recomendado", "PLA, PETG…"], ["layerHeight", "Altura de camada", "0,2 mm"], ["infill", "Preenchimento", "15%"], ["printer", "Impressora utilizada", "Bambu Lab P1S"], ["printTime", "Tempo de impressão", "3h 20min"], ["dimensions", "Dimensões", "100 x 80 x 120 mm"]].map(([k, l, ph]) => (
            <div key={k} className={field}><label className="label" htmlFor={k}>{l}</label><input id={k} name={k} defaultValue={(product?.[k as keyof ProductFormData] as string | null) ?? ""} placeholder={ph} className="input" /></div>
          ))}
          <div className={field}><label className="label" htmlFor="piecesCount">Número de peças</label><input id="piecesCount" name="piecesCount" type="number" min={1} defaultValue={product?.piecesCount ?? 1} className="input" /></div>
          <label className="flex items-center gap-2 self-end pb-3 text-sm"><input type="checkbox" name="supports" defaultChecked={product?.supports} className="size-4 accent-[var(--color-primary)]" /> Precisa de suportes</label>
        </div>
      </section>

      <div className="sticky bottom-4 z-10 flex items-center gap-3 rounded-2xl border border-line-strong bg-surface-2/95 p-3 backdrop-blur">
        <SubmitButton pendingText="Salvando…">{product?.id ? "Salvar alterações" : "Criar produto e enviar arquivos →"}</SubmitButton>
        <div className="flex-1"><FormMessage state={state} /></div>
      </div>
    </form>
  );
}
