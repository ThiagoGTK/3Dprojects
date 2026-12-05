/**
 * Camada de dados da VITRINE ESTÁTICA.
 *
 * Na loja completa, os dados vêm do PostgreSQL (src/lib/queries.ts).
 * Aqui eles vêm de data/catalog.json (gerado por scripts/export-data.ts),
 * e as mesmas regras de busca, filtro, ordenação e paginação são refeitas em JavaScript.
 * Assim as páginas e componentes da loja podem ser reaproveitados quase sem mudança.
 */
import raw from "../data/catalog.json";

/** Prefixo do site no GitHub Pages (ex.: "/3Dprojects"). Vazio quando roda na raiz. */
export const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
/** Arquivos de /public precisam do prefixo: next/image e fetch() não o adicionam sozinhos. */
export const asset = (url: string) => (url.startsWith("/") ? `${BASE_PATH}${url}` : url);

// ---------------- Tipos ----------------
export type Category = { slug: string; name: string; icon: string | null; description: string | null; featured: boolean; position: number; count: number };
export type Creator = { slug: string; name: string; avatarColor: string; location: string | null; bio: string | null; productsCount: number; sales: number; rating: number };
export type Review = { rating: number; comment: string | null; createdAt: string; userName: string };
export type Product = {
  id: string; slug: string; title: string; shortDescription: string; description: string;
  priceCents: number; compareAtPriceCents: number | null; featured: boolean; tags: string[];
  material: string | null; layerHeight: string | null; infill: string | null; supports: boolean;
  printer: string | null; printTime: string | null; dimensions: string | null; piecesCount: number; license: string;
  previewModelUrl: string | null; salesCount: number; ratingAvg: number; ratingCount: number; publishedAt: string;
  categorySlug: string | null; categoryName: string | null; creatorSlug: string | null; creatorName: string | null;
  images: { url: string; alt: string | null }[];
  files: { format: string; filename: string; sizeBytes: number }[];
  reviews: Review[];
};
/** Mesmo formato do card da loja completa (src/lib/queries.ts), para reutilizar o ProductCard. */
export type ProductCardData = {
  id: string; slug: string; title: string; priceCents: number; compareAtPriceCents: number | null;
  ratingAvg: string; ratingCount: number; salesCount: number; publishedAt: Date | null;
  categoryName: string | null; categorySlug: string | null; creatorName: string | null; image: string | null;
};
export type Coupon = { code: string; type: "percent" | "fixed"; value: number; minSubtotalCents: number };

// ---------------- Dados (com os caminhos de imagem/STL já prefixados) ----------------
const data = raw as unknown as { makers: number; categories: Category[]; creators: Creator[]; products: Product[]; coupons: Coupon[] };
export const PRODUCTS: Product[] = data.products.map((p) => ({
  ...p,
  previewModelUrl: p.previewModelUrl ? asset(p.previewModelUrl) : null,
  images: p.images.map((i) => ({ ...i, url: asset(i.url) })),
}));
export const CATEGORIES = data.categories;
export const CREATORS = data.creators;
export const COUPONS = data.coupons;

export const toCard = (p: Product): ProductCardData => ({
  id: p.id, slug: p.slug, title: p.title, priceCents: p.priceCents, compareAtPriceCents: p.compareAtPriceCents,
  ratingAvg: String(p.ratingAvg), ratingCount: p.ratingCount, salesCount: p.salesCount, publishedAt: new Date(p.publishedAt),
  categoryName: p.categoryName, categorySlug: p.categorySlug, creatorName: p.creatorName, image: p.images[0]?.url ?? null,
});

// ---------------- Busca e listagem ----------------
export type SortKey = "relevancia" | "mais-vendidos" | "recentes" | "menor-preco" | "maior-preco" | "melhor-avaliados";
export type ListParams = {
  q?: string; category?: string; creator?: string; price?: "gratis" | "pagos";
  min?: number; max?: number; rating?: number; sort?: SortKey; page?: number; perPage?: number;
};

/** Normaliza para comparar sem acentos e sem maiúsculas (equivale ao unaccent(lower()) do SQL). */
const norm = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

/** Trigramas de uma palavra, como o pg_trgm faz (usado para tolerar erros de digitação). */
function trigrams(word: string) {
  const w = `  ${word} `;
  const set = new Set<string>();
  for (let i = 0; i < w.length - 2; i++) set.add(w.slice(i, i + 3));
  return set;
}
/** Similaridade aproximada do termo com a melhor palavra do título (0 a 1), como word_similarity. */
function wordSimilarity(term: string, title: string) {
  const t = trigrams(term);
  let best = 0;
  for (const word of title.split(/[^a-z0-9]+/).filter(Boolean)) {
    const w = trigrams(word);
    let common = 0;
    for (const g of t) if (w.has(g)) common++;
    best = Math.max(best, common / t.size);
  }
  return best;
}

/** Busca "inteligente": título, descrição, tags, categoria e criador, ignorando acentos e tolerando erros. */
function matches(p: Product, q: string) {
  const term = norm(q);
  const hay = norm([p.title, p.shortDescription, p.tags.join(" "), p.categoryName ?? "", p.creatorName ?? ""].join(" "));
  return hay.includes(term) || wordSimilarity(term, norm(p.title)) > 0.45;
}

/** Mesmo contrato de listProducts() da loja: filtra, ordena e pagina. */
export function listProducts(params: ListParams = {}) {
  const page = Math.max(1, params.page ?? 1);
  const perPage = Math.min(48, params.perPage ?? 24);
  const q = params.q?.trim().slice(0, 80);

  let items = PRODUCTS.filter((p) => {
    if (q && !matches(p, q)) return false;
    if (params.category && p.categorySlug !== params.category) return false;
    if (params.creator && p.creatorSlug !== params.creator) return false;
    if (params.price === "gratis" && p.priceCents !== 0) return false;
    if (params.price === "pagos" && p.priceCents <= 0) return false;
    if (params.min != null && !Number.isNaN(params.min) && p.priceCents < Math.round(params.min * 100)) return false;
    if (params.max != null && !Number.isNaN(params.max) && p.priceCents > Math.round(params.max * 100)) return false;
    if (params.rating && p.ratingAvg < params.rating) return false;
    return true;
  });

  const by = (f: (p: Product) => number) => (a: Product, b: Product) => f(b) - f(a); // decrescente
  const sorters: Record<SortKey, (a: Product, b: Product) => number> = {
    "mais-vendidos": by((p) => p.salesCount),
    recentes: by((p) => +new Date(p.publishedAt)),
    "menor-preco": (a, b) => a.priceCents - b.priceCents || b.salesCount - a.salesCount,
    "maior-preco": by((p) => p.priceCents),
    "melhor-avaliados": (a, b) => b.ratingAvg - a.ratingAvg || b.ratingCount - a.ratingCount,
    relevancia: q
      ? (a, b) => wordSimilarity(norm(q), norm(b.title)) - wordSimilarity(norm(q), norm(a.title)) || b.salesCount - a.salesCount
      : (a, b) => Number(b.featured) - Number(a.featured) || b.salesCount - a.salesCount,
  };
  items = [...items].sort(sorters[params.sort ?? "relevancia"] ?? sorters.relevancia);

  const total = items.length;
  return {
    items: items.slice((page - 1) * perPage, page * perPage).map(toCard),
    total, page, perPage,
    pages: Math.max(1, Math.ceil(total / perPage)),
  };
}

// ---------------- Consultas individuais ----------------
export const getProductBySlug = (slug: string) => PRODUCTS.find((p) => p.slug === slug) ?? null;
export const getCategoryBySlug = (slug: string) => CATEGORIES.find((c) => c.slug === slug) ?? null;
export const getCreatorBySlug = (slug: string) => CREATORS.find((c) => c.slug === slug) ?? null;

/** Relacionados: mesma categoria primeiro, depois tags em comum; mais vendidos antes. */
export function getRelatedProducts(p: Product, limit = 4) {
  return PRODUCTS.filter((o) => o.id !== p.id && (o.categorySlug === p.categorySlug || o.tags.some((t) => p.tags.includes(t))))
    .sort((a, b) => Number(b.categorySlug === p.categorySlug) - Number(a.categorySlug === p.categorySlug) || b.salesCount - a.salesCount)
    .slice(0, limit)
    .map(toCard);
}

/** Depoimentos da home: notas 5 com comentário mais longo, mais recentes primeiro. */
export function getTestimonials(limit = 3) {
  return PRODUCTS.flatMap((p) => p.reviews.filter((r) => r.rating >= 5 && (r.comment?.length ?? 0) > 40).map((r) => ({ ...r, productTitle: p.title, productSlug: p.slug })))
    .sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt))
    .slice(0, limit);
}

export function getStoreStats() {
  return {
    products: PRODUCTS.length,
    free: PRODUCTS.filter((p) => p.priceCents === 0).length,
    downloads: PRODUCTS.reduce((t, p) => t + p.salesCount, 0),
    makers: data.makers,
  };
}
