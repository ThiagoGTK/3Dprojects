"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Menu, X } from "lucide-react";
import { CategoryIcon } from "@/components/ui/category-icon";
import { Logo } from "@/components/ui/logo";

type Cat = { name: string; slug: string; icon: string | null };

/** Menu lateral para celulares e tablets. */
export function MobileMenu({ categories, user }: { categories: Cat[]; user: { name: string; role: string } | null }) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  useEffect(() => setOpen(false), [pathname]); // fecha ao navegar
  useEffect(() => { document.body.style.overflow = open ? "hidden" : ""; }, [open]);
  const item = "block rounded-lg px-3 py-2.5 text-sm hover:bg-surface-3";
  return (
    <>
      <button className="btn-ghost -ml-2 p-2 lg:hidden" onClick={() => setOpen(true)} aria-label="Abrir menu"><Menu className="size-5" /></button>
      {/* Portal: o menu é desenhado direto no <body>. Dentro do cabeçalho ele ficaria "preso",
          porque o backdrop-blur do header limita elementos position:fixed à área do próprio header. */}
      {open && createPortal(
        <div className="fixed inset-0 z-[60] lg:hidden">
          <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={() => setOpen(false)} />
          <aside className="absolute inset-y-0 left-0 flex w-80 max-w-[85%] flex-col overflow-y-auto border-r border-line bg-surface p-4 animate-fade-up">
            <div className="mb-4 flex items-center justify-between">
              <Logo />
              <button className="btn-ghost p-2" onClick={() => setOpen(false)} aria-label="Fechar menu"><X className="size-5" /></button>
            </div>
            <nav className="space-y-1">
              <Link href="/modelos" className={item}>Explorar modelos</Link>
              <Link href="/modelos?preco=gratis" className={item}>Gratuitos</Link>
              <Link href="/criadores" className={item}>Criadores</Link>
              <Link href="/carrinho" className={item}>Carrinho</Link>
              {user ? (
                <>
                  <Link href="/conta" className={item}>Minha conta</Link>
                  <Link href="/conta/biblioteca" className={item}>Minha biblioteca</Link>
                  {user.role === "admin" && <Link href="/admin" className={`${item} text-accent`}>Painel administrativo</Link>}
                </>
              ) : (
                <Link href="/entrar" className={`${item} text-accent`}>Entrar / Criar conta</Link>
              )}
            </nav>
            <p className="mb-2 mt-6 px-3 text-xs font-semibold uppercase tracking-wider text-subtle">Categorias</p>
            <nav className="space-y-0.5">
              {categories.map((c) => (
                <Link key={c.slug} href={`/categorias/${c.slug}`} className={`${item} flex items-center gap-3`}>
                  <CategoryIcon name={c.icon} className="size-4 text-primary" /> {c.name}
                </Link>
              ))}
            </nav>
          </aside>
        </div>,
        document.body,
      )}
    </>
  );
}
