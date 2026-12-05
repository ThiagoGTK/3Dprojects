/**
 * Listagem completa (filtros + ordenação + grade + paginação).
 * Reutilizada em /modelos, /categorias/[slug] e /criadores/[slug].
 */
import { Suspense } from "react";
import Link from "next/link";
import { SearchX } from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { getCategories, getFavoriteIds, listProducts, type ListParams, type SortKey } from "@/lib/queries";
import { ProductGrid } from "@/components/product/product-card";
import { Pagination } from "@/components/ui/pagination";
import { FiltersPanel, SortSelect } from "./filters";

export type SearchParams = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

/** Converte os parâmetros da URL em filtros para a consulta. */
export function parseParams(sp: SearchParams): ListParams {
  const num = (k: string) => { const v = one(sp[k]); if (!v) return undefined; const n = Number(v.replace(",", ".")); return Number.isFinite(n) ? n : undefined; };
  const preco = one(sp.preco);
  return {
    q: one(sp.q),
    category: one(sp.categoria),
    price: preco === "gratis" || preco === "pagos" ? preco : undefined,
    min: num("min"),
    max: num("max"),
    rating: num("nota"),
    sort: (one(sp.ordem) as SortKey) ?? "relevancia",
    page: num("pagina") ?? 1,
  };
}

export async function CatalogView({ searchParams, basePath, fixed = {}, showCategories = true }: { searchParams: SearchParams; basePath: string; fixed?: Partial<ListParams>; showCategories?: boolean }) {
  const params = { ...parseParams(searchParams), ...fixed };
  const user = await getCurrentUser();
  const [result, categories, favs] = await Promise.all([listProducts(params), getCategories(), user ? getFavoriteIds(user.id) : Promise.resolve([])]);
  const linkParams = Object.fromEntries(Object.entries(searchParams).map(([k, v]) => [k, one(v)]));

  return (
    <div className="flex gap-8">
      <Suspense>
        <div className="hidden lg:block"><FiltersPanel categories={categories} showCategories={showCategories} /></div>
      </Suspense>
      <div className="min-w-0 flex-1">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-muted">
            <span className="font-semibold text-fg">{result.total}</span> {result.total === 1 ? "modelo encontrado" : "modelos encontrados"}
            {params.q && <> para “<span className="text-fg">{params.q}</span>”</>}
          </p>
          <div className="flex items-center gap-2">
            <Suspense><div className="lg:hidden"><FiltersPanel categories={categories} showCategories={showCategories} /></div></Suspense>
            <Suspense><SortSelect /></Suspense>
          </div>
        </div>
        {result.items.length ? (
          <>
            <ProductGrid items={result.items} favorites={favs} cols={3} />
            <Pagination page={result.page} pages={result.pages} basePath={basePath} params={linkParams} />
          </>
        ) : (
          <div className="card flex flex-col items-center px-6 py-16 text-center">
            <SearchX className="size-12 text-subtle" />
            <p className="mt-4 text-lg font-semibold">Nenhum modelo encontrado</p>
            <p className="mt-1 max-w-sm text-sm text-muted">Tente outros termos de busca ou remova alguns filtros.</p>
            <Link href={basePath} className="btn-outline mt-6">Limpar filtros</Link>
          </div>
        )}
      </div>
    </div>
  );
}
