/**
 * Cabeçalho do site (Server Component): lê o usuário logado e as categorias no servidor
 * e repassa para as partes interativas (busca, carrinho, menu do usuário).
 */
import Link from "next/link";
import { Heart } from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { getCategories } from "@/lib/queries";
import { Logo } from "@/components/ui/logo";
import { SearchBar } from "./search-bar";
import { CartButton } from "./cart-button";
import { UserMenu } from "./user-menu";
import { MobileMenu } from "./mobile-menu";
import { CategoriesDropdown } from "./categories-dropdown";

export async function Header() {
  const [user, categories] = await Promise.all([getCurrentUser(), getCategories()]);
  const cats = categories.map((c) => ({ name: c.name, slug: c.slug, icon: c.icon, count: c.count }));
  return (
    <header className="sticky top-0 z-50 border-b border-line/70 bg-bg/80 backdrop-blur-xl">
      <div className="container-x flex h-16 items-center gap-4">
        <MobileMenu categories={cats} user={user ? { name: user.name, role: user.role } : null} />
        <Logo />
        <nav className="ml-4 hidden items-center gap-1 lg:flex" aria-label="Principal">
          <Link href="/modelos" className="btn-ghost btn-sm text-sm">Explorar</Link>
          <CategoriesDropdown categories={cats} />
          <Link href="/modelos?preco=gratis" className="btn-ghost btn-sm text-sm">Gratuitos</Link>
          <Link href="/criadores" className="btn-ghost btn-sm text-sm">Criadores</Link>
        </nav>
        <div className="ml-auto flex flex-1 items-center justify-end gap-1.5 md:gap-2">
          <div className="hidden max-w-md flex-1 md:block">
            <SearchBar />
          </div>
          <Link href="/conta/favoritos" className="btn-ghost hidden p-2.5 sm:inline-flex" aria-label="Favoritos" title="Favoritos">
            <Heart className="size-5" />
          </Link>
          <CartButton />
          <UserMenu user={user ? { name: user.name, email: user.email, role: user.role } : null} />
        </div>
      </div>
      <div className="container-x pb-3 md:hidden">
        <SearchBar />
      </div>
    </header>
  );
}
