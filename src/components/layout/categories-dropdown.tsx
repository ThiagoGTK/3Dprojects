"use client";
import Link from "next/link";
import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { CategoryIcon } from "@/components/ui/category-icon";

type Cat = { name: string; slug: string; icon: string | null; count: number };

/** Menu suspenso de categorias (abre ao passar o mouse ou clicar). */
export function CategoriesDropdown({ categories }: { categories: Cat[] }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="relative" onMouseEnter={() => setOpen(true)} onMouseLeave={() => setOpen(false)}>
      <button className="btn-ghost btn-sm text-sm" onClick={() => setOpen((o) => !o)} aria-expanded={open}>
        Categorias <ChevronDown className={`size-4 transition ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <div className="absolute left-0 top-full pt-2">
          <div className="grid w-[540px] grid-cols-2 gap-1 rounded-2xl border border-line-strong bg-surface-2 p-2 shadow-2xl animate-fade-up">
            {categories.map((c) => (
              <Link key={c.slug} href={`/categorias/${c.slug}`} onClick={() => setOpen(false)} className="flex items-center gap-3 rounded-xl px-3 py-2.5 transition hover:bg-surface-3">
                <span className="grid size-9 place-items-center rounded-lg bg-primary/10 text-primary"><CategoryIcon name={c.icon} className="size-4.5" /></span>
                <span className="flex-1 text-sm font-medium">{c.name}</span>
                <span className="text-xs text-subtle">{c.count}</span>
              </Link>
            ))}
            <Link href="/categorias" onClick={() => setOpen(false)} className="col-span-2 rounded-xl px-3 py-2 text-center text-sm font-medium text-accent hover:bg-surface-3">Ver todas as categorias</Link>
          </div>
        </div>
      )}
    </div>
  );
}
