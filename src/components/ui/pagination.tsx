import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";

/** Paginação que preserva os demais filtros da URL. */
export function Pagination({ page, pages, basePath, params }: { page: number; pages: number; basePath: string; params: Record<string, string | undefined> }) {
  if (pages <= 1) return null;
  const href = (p: number) => {
    const sp = new URLSearchParams(Object.entries(params).filter(([, v]) => v) as [string, string][]);
    if (p > 1) sp.set("pagina", String(p)); else sp.delete("pagina");
    const qs = sp.toString();
    return `${basePath}${qs ? `?${qs}` : ""}`;
  };
  const nums = Array.from({ length: pages }, (_, i) => i + 1).filter((n) => n === 1 || n === pages || Math.abs(n - page) <= 1);
  return (
    <nav className="mt-10 flex items-center justify-center gap-1.5" aria-label="Paginação">
      {page > 1 && <Link href={href(page - 1)} className="btn-outline btn-sm"><ChevronLeft className="size-4" /> Anterior</Link>}
      {nums.map((n, i) => (
        <span key={n} className="flex items-center gap-1.5">
          {i > 0 && n - nums[i - 1] > 1 && <span className="text-subtle">…</span>}
          <Link href={href(n)} className={n === page ? "btn-primary btn-sm" : "btn-ghost btn-sm"} aria-current={n === page ? "page" : undefined}>{n}</Link>
        </span>
      ))}
      {page < pages && <Link href={href(page + 1)} className="btn-outline btn-sm">Próxima <ChevronRight className="size-4" /></Link>}
    </nav>
  );
}
