"use client";
/**
 * Filtros do catálogo. Todo filtro vive na URL (?ordem=...&preco=...), o que permite
 * compartilhar links, usar o botão "voltar" e indexar páginas filtradas.
 */
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { SlidersHorizontal, Star, X } from "lucide-react";
import { CategoryIcon } from "@/components/ui/category-icon";

type Cat = { name: string; slug: string; icon: string | null; count: number };
export const SORT_OPTIONS: [string, string][] = [
  ["relevancia", "Relevância"],
  ["mais-vendidos", "Mais vendidos"],
  ["recentes", "Mais recentes"],
  ["menor-preco", "Menor preço"],
  ["maior-preco", "Maior preço"],
  ["melhor-avaliados", "Melhor avaliados"],
];

function useUrlState() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [pending, start] = useTransition();
  const set = (updates: Record<string, string | null>) => {
    const sp = new URLSearchParams(params.toString());
    for (const [k, v] of Object.entries(updates)) v ? sp.set(k, v) : sp.delete(k);
    sp.delete("pagina"); // qualquer filtro novo volta para a página 1
    start(() => router.push(`${pathname}${sp.size ? `?${sp}` : ""}`, { scroll: false }));
  };
  return { params, set, pending };
}

/** Seletor de ordenação (topo da listagem). */
export function SortSelect() {
  const { params, set } = useUrlState();
  return (
    <label className="flex items-center gap-2 text-sm text-muted">
      <span className="hidden sm:inline">Ordenar por</span>
      <select value={params.get("ordem") ?? "relevancia"} onChange={(e) => set({ ordem: e.target.value === "relevancia" ? null : e.target.value })} className="input w-auto py-2 pr-8" aria-label="Ordenar por">
        {SORT_OPTIONS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
      </select>
    </label>
  );
}

/** Painel lateral de filtros (vira gaveta no celular). */
export function FiltersPanel({ categories, showCategories = true }: { categories: Cat[]; showCategories?: boolean }) {
  const { params, set, pending } = useUrlState();
  const [open, setOpen] = useState(false);
  const [min, setMin] = useState(params.get("min") ?? "");
  const [max, setMax] = useState(params.get("max") ?? "");
  useEffect(() => { setMin(params.get("min") ?? ""); setMax(params.get("max") ?? ""); }, [params]);
  const price = params.get("preco");
  const rating = params.get("nota");
  const activeCount = ["preco", "min", "max", "nota", "categoria"].filter((k) => params.get(k)).length;

  const chip = (active: boolean) => `w-full rounded-lg px-3 py-2 text-left text-sm transition ${active ? "bg-primary/15 text-fg ring-1 ring-primary/50" : "text-muted hover:bg-surface-3 hover:text-fg"}`;

  const panel = (
    <div className={`space-y-7 ${pending ? "opacity-60" : ""}`}>
      <div>
        <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-subtle">Tipo</p>
        <div className="space-y-1">
          <button className={chip(!price)} onClick={() => set({ preco: null })}>Todos</button>
          <button className={chip(price === "gratis")} onClick={() => set({ preco: "gratis", min: null, max: null })}>Gratuitos</button>
          <button className={chip(price === "pagos")} onClick={() => set({ preco: "pagos" })}>Pagos</button>
        </div>
      </div>
      <div>
        <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-subtle">Faixa de preço (R$)</p>
        <form className="flex items-center gap-2" onSubmit={(e) => { e.preventDefault(); set({ min: min || null, max: max || null, preco: null }); }}>
          <input value={min} onChange={(e) => setMin(e.target.value)} inputMode="decimal" placeholder="Mín." className="input py-2" aria-label="Preço mínimo" />
          <span className="text-subtle">–</span>
          <input value={max} onChange={(e) => setMax(e.target.value)} inputMode="decimal" placeholder="Máx." className="input py-2" aria-label="Preço máximo" />
          <button className="btn-outline btn-sm py-2" type="submit">OK</button>
        </form>
      </div>
      <div>
        <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-subtle">Avaliação</p>
        <div className="space-y-1">
          {[4, 3].map((n) => (
            <button key={n} className={chip(rating === String(n))} onClick={() => set({ nota: rating === String(n) ? null : String(n) })}>
              <span className="inline-flex items-center gap-1.5"><Star className="size-4 fill-amber-400 text-amber-400" /> {n}+ estrelas</span>
            </button>
          ))}
        </div>
      </div>
      {showCategories && (
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-subtle">Categorias</p>
          <div className="space-y-0.5">
            <button className={chip(!params.get("categoria"))} onClick={() => set({ categoria: null })}>Todas</button>
            {categories.map((c) => (
              <button key={c.slug} className={chip(params.get("categoria") === c.slug)} onClick={() => set({ categoria: c.slug })}>
                <span className="flex items-center gap-2"><CategoryIcon name={c.icon} className="size-4 text-primary" /><span className="flex-1">{c.name}</span><span className="text-xs text-subtle">{c.count}</span></span>
              </button>
            ))}
          </div>
        </div>
      )}
      {activeCount > 0 && (
        <button className="btn-ghost btn-sm w-full" onClick={() => set({ preco: null, min: null, max: null, nota: null, categoria: null })}>
          <X className="size-4" /> Limpar filtros
        </button>
      )}
    </div>
  );

  return (
    <>
      <button className="btn-outline lg:hidden" onClick={() => setOpen(true)}>
        <SlidersHorizontal className="size-4" /> Filtros {activeCount > 0 && <span className="badge bg-primary text-white">{activeCount}</span>}
      </button>
      <aside className="hidden w-60 shrink-0 lg:block">{panel}</aside>
      {open && (
        <div className="fixed inset-0 z-[60] lg:hidden">
          <div className="absolute inset-0 bg-black/70" onClick={() => setOpen(false)} />
          <div className="absolute inset-y-0 right-0 w-80 max-w-[90%] overflow-y-auto border-l border-line bg-surface p-5 animate-fade-up">
            <div className="mb-5 flex items-center justify-between"><p className="font-semibold">Filtros</p><button className="btn-ghost p-2" onClick={() => setOpen(false)} aria-label="Fechar"><X className="size-5" /></button></div>
            {panel}
            <button className="btn-primary mt-6 w-full" onClick={() => setOpen(false)}>Ver resultados</button>
          </div>
        </div>
      )}
    </>
  );
}
