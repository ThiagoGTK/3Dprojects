/**
 * Cabeçalho da vitrine. Igual ao da loja (src/components/layout/header.tsx),
 * mas sem usuário logado: as categorias vêm do JSON e a busca é feita no navegador.
 */
import { Suspense } from "react";
import Link from "next/link";
import { Heart, User } from "lucide-react";
import { Logo } from "@/components/ui/logo";
import { CartButton } from "@/components/layout/cart-button";
import { MobileMenu } from "@/components/layout/mobile-menu";
import { CategoriesDropdown } from "@/components/layout/categories-dropdown";
import { CATEGORIES } from "@vitrine/lib/data";
import { SearchBar } from "./search-bar";

export function Header() {
  const cats = CATEGORIES.map((c) => ({ name: c.name, slug: c.slug, icon: c.icon, count: c.count }));
  return (
    <header className="sticky top-0 z-50 border-b border-line/70 bg-bg/80 backdrop-blur-xl">
      <div className="container-x flex h-16 items-center gap-4">
        <MobileMenu categories={cats} user={null} />
        <Logo />
        <nav className="ml-4 hidden items-center gap-1 lg:flex" aria-label="Principal">
          <Link href="/modelos" className="btn-ghost btn-sm text-sm">Explorar</Link>
          <CategoriesDropdown categories={cats} />
          <Link href="/modelos?preco=gratis" className="btn-ghost btn-sm text-sm">Gratuitos</Link>
          <Link href="/criadores" className="btn-ghost btn-sm text-sm">Criadores</Link>
        </nav>
        <div className="ml-auto flex flex-1 items-center justify-end gap-1.5 md:gap-2">
          {/* Suspense: a busca lê ?q= da URL, o que só existe no navegador numa página estática */}
          <div className="hidden max-w-md flex-1 md:block"><Suspense><SearchBar /></Suspense></div>
          <Link href="/conta/favoritos" className="btn-ghost hidden p-2.5 sm:inline-flex" aria-label="Favoritos" title="Favoritos">
            <Heart className="size-5" />
          </Link>
          <CartButton />
          <Link href="/entrar" className="btn-primary btn-sm ml-1 hidden sm:inline-flex"><User className="size-4" /> Entrar</Link>
        </div>
      </div>
      <div className="container-x pb-3 md:hidden"><Suspense><SearchBar /></Suspense></div>
    </header>
  );
}
