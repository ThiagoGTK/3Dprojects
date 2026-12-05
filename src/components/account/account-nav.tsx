"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Download, Heart, LogOut, Package, User } from "lucide-react";
import { logoutAction } from "@/app/actions/auth";

const LINKS = [
  { href: "/conta", label: "Meus dados", icon: User },
  { href: "/conta/biblioteca", label: "Biblioteca", icon: Download },
  { href: "/conta/pedidos", label: "Pedidos", icon: Package },
  { href: "/conta/favoritos", label: "Favoritos", icon: Heart },
];

/** Navegação da área do cliente (horizontal no celular, lateral no desktop). */
export function AccountNav() {
  const path = usePathname();
  return (
    <nav className="flex gap-1 overflow-x-auto lg:flex-col">
      {LINKS.map(({ href, label, icon: Icon }) => {
        const active = href === "/conta" ? path === href : path.startsWith(href);
        return (
          <Link key={href} href={href} className={`flex shrink-0 items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${active ? "bg-primary/15 text-fg ring-1 ring-primary/40" : "text-muted hover:bg-surface-2 hover:text-fg"}`}>
            <Icon className="size-4" /> {label}
          </Link>
        );
      })}
      <form action={logoutAction}>
        <button className="flex shrink-0 items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-medium text-muted hover:bg-surface-2 hover:text-fg"><LogOut className="size-4" /> Sair</button>
      </form>
    </nav>
  );
}
