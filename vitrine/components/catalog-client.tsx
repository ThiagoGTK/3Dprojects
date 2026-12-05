"use client";
/**
 * Catálogo da vitrine (busca + filtros + ordenação + paginação).
 * Na loja, isso roda no servidor com SQL (src/components/catalog/catalog-view.tsx).
 * Aqui, lê os filtros da URL e filtra o catálogo no navegador — os mesmos componentes
 * de filtro (FiltersPanel, SortSelect) e de paginação da loja são reaproveitados.
 */
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { SearchX } from "lucide-react";
import { FiltersPanel, SortSelect } from "@/components/catalog/filters";
import { Pagination } from "@/components/ui/pagination";
import { CATEGORIES, listProducts, type ListParams, type SortKey } from "@vitrine/lib/data";
import { FavGrid } from "./fav-grid";

/** Converte os parâmetros da URL em filtros (mesmas regras de parseParams da loja). */
function parseParams(sp: URLSearchParams): ListParams {
  const num = (k: string) => { const v = sp.get(k); if (!v) return undefined; const n = Number(v.replace(",", ".")); return Number.isFinite(n) ? n : undefined; };
  const preco = sp.get("preco");
  return {
    q: sp.get("q") ?? undefined,
    category: sp.get("categoria") ?? undefined,
    price: preco === "gratis" || preco === "pagos" ? preco : undefined,
    min: num("min"), max: num("max"), rating: num("nota"),
    sort: (sp.get("ordem") as SortKey) ?? "relevancia",
    page: num("pagina") ?? 1,
  };
}

export function CatalogClient({ fixed = {}, showCategories = true }: { fixed?: Partial<ListParams>; showCategories?: boolean }) {
  const sp = useSearchParams();
  const pathname = usePathname(); // já vem sem o basePath, como os Links esperam
  const params = { ...parseParams(sp), ...fixed };
  const result = listProducts(params);
  const linkParams = Object.fromEntries(sp.entries());

  return (
    <div className="flex gap-8">
      <div className="hidden lg:block"><FiltersPanel categories={CATEGORIES} showCategories={showCategories} /></div>
      <div className="min-w-0 flex-1">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-muted">
            <span className="font-semibold text-fg">{result.total}</span> {result.total === 1 ? "modelo encontrado" : "modelos encontrados"}
            {params.q && <> para “<span className="text-fg">{params.q}</span>”</>}
          </p>
          <div className="flex items-center gap-2">
            <div className="lg:hidden"><FiltersPanel categories={CATEGORIES} showCategories={showCategories} /></div>
            <SortSelect />
          </div>
        </div>
        {result.items.length ? (
          <>
            <FavGrid items={result.items} cols={3} />
            <Pagination page={result.page} pages={result.pages} basePath={pathname} params={linkParams} />
          </>
        ) : (
          <div className="card flex flex-col items-center px-6 py-16 text-center">
            <SearchX className="size-12 text-subtle" />
            <p className="mt-4 text-lg font-semibold">Nenhum modelo encontrado</p>
            <p className="mt-1 max-w-sm text-sm text-muted">Tente outros termos de busca ou remova alguns filtros.</p>
            <Link href={pathname} className="btn-outline mt-6">Limpar filtros</Link>
          </div>
        )}
      </div>
    </div>
  );
}

/** Esqueleto mostrado enquanto o navegador lê os filtros da URL. */
export function CatalogSkeleton() {
  return (
    <div className="flex gap-8">
      <div className="hidden w-60 shrink-0 space-y-3 lg:block">{Array.from({ length: 6 }, (_, i) => <div key={i} className="skeleton h-9" />)}</div>
      <div className="grid flex-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">{Array.from({ length: 6 }, (_, i) => <div key={i} className="skeleton aspect-[4/5]" />)}</div>
    </div>
  );
}
