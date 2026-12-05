"use client";
/**
 * Barra de busca com AUTOCOMPLETAR:
 * - Ao digitar, consulta /api/search (com "debounce" de 250 ms para não sobrecarregar o servidor).
 * - Enter leva para /modelos?q=termo com todos os resultados.
 * - Navegável pelo teclado (setas + Enter + Esc).
 */
import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Loader2, Search } from "lucide-react";
import { formatPrice } from "@/lib/utils";

type Suggestion = { id: string; slug: string; title: string; priceCents: number; image: string | null; categoryName: string | null };

export function SearchBar() {
  const router = useRouter();
  const params = useSearchParams();
  const [q, setQ] = useState(params.get("q") ?? "");
  const [items, setItems] = useState<Suggestion[]>([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [active, setActive] = useState(-1);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const term = q.trim();
    if (term.length < 2) { setItems([]); return; }
    const ctrl = new AbortController();
    const t = setTimeout(async () => {
      setLoading(true);
      try {
        const r = await fetch(`/api/search?q=${encodeURIComponent(term)}`, { signal: ctrl.signal });
        setItems(await r.json());
        setActive(-1);
      } catch {}
      setLoading(false);
    }, 250);
    return () => { clearTimeout(t); ctrl.abort(); };
  }, [q]);

  // Fecha ao clicar fora
  useEffect(() => {
    const onClick = (e: MouseEvent) => !box.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setOpen(false);
    if (active >= 0 && items[active]) return router.push(`/modelo/${items[active].slug}`);
    router.push(q.trim() ? `/modelos?q=${encodeURIComponent(q.trim())}` : "/modelos");
  }

  return (
    <div ref={box} className="relative w-full">
      <form onSubmit={submit} role="search">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-subtle" />
        <input
          type="search"
          value={q}
          onChange={(e) => { setQ(e.target.value); setOpen(true); }}
          onFocus={() => setOpen(true)}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown") { e.preventDefault(); setActive((a) => Math.min(a + 1, items.length - 1)); }
            if (e.key === "ArrowUp") { e.preventDefault(); setActive((a) => Math.max(a - 1, -1)); }
            if (e.key === "Escape") setOpen(false);
          }}
          placeholder="Buscar modelos, categorias, criadores…"
          className="input rounded-full py-2 pl-10 pr-10"
          aria-label="Buscar modelos 3D"
          autoComplete="off"
        />
        {loading && <Loader2 className="absolute right-3.5 top-1/2 size-4 -translate-y-1/2 animate-spin text-subtle" />}
      </form>
      {open && q.trim().length >= 2 && !loading && (
        <div className="absolute left-0 right-0 top-full z-50 mt-2 overflow-hidden rounded-2xl border border-line-strong bg-surface-2 shadow-2xl animate-fade-up">
          {items.length === 0 ? (
            <p className="px-4 py-5 text-sm text-muted">Nenhum modelo encontrado para “{q}”.</p>
          ) : (
            <ul>
              {items.map((it, i) => (
                <li key={it.id}>
                  <Link href={`/modelo/${it.slug}`} onClick={() => setOpen(false)} className={`flex items-center gap-3 px-3 py-2.5 transition ${i === active ? "bg-surface-3" : "hover:bg-surface-3"}`}>
                    <div className="relative size-11 shrink-0 overflow-hidden rounded-lg bg-surface">
                      {it.image && <Image src={it.image} alt="" fill sizes="44px" className="object-cover" />}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{it.title}</p>
                      <p className="text-xs text-subtle">{it.categoryName}</p>
                    </div>
                    <span className={`text-sm font-semibold ${it.priceCents === 0 ? "text-success" : ""}`}>{it.priceCents === 0 ? "Grátis" : formatPrice(it.priceCents)}</span>
                  </Link>
                </li>
              ))}
              <li>
                <Link href={`/modelos?q=${encodeURIComponent(q.trim())}`} onClick={() => setOpen(false)} className="block border-t border-line px-4 py-3 text-center text-sm font-medium text-accent hover:bg-surface-3">
                  Ver todos os resultados para “{q.trim()}”
                </Link>
              </li>
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
