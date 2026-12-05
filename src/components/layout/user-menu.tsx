"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Download, Heart, LayoutDashboard, LogOut, Package, User } from "lucide-react";
import { logoutAction } from "@/app/actions/auth";

type U = { name: string; email: string; role: string } | null;

/** Menu da conta: avatar com iniciais + atalhos. Sem login, mostra "Entrar". */
export function UserMenu({ user }: { user: U }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const f = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener("mousedown", f);
    return () => document.removeEventListener("mousedown", f);
  }, []);

  if (!user)
    return (
      <Link href="/entrar" className="btn-primary btn-sm ml-1 hidden sm:inline-flex">
        <User className="size-4" /> Entrar
      </Link>
    );

  const initials = user.name.split(" ").map((p) => p[0]).slice(0, 2).join("").toUpperCase();
  const link = "flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-muted hover:bg-surface-3 hover:text-fg";
  return (
    <div ref={ref} className="relative ml-1">
      <button onClick={() => setOpen((o) => !o)} className="grid size-9 place-items-center rounded-full bg-gradient-to-br from-primary to-accent text-sm font-bold text-white ring-2 ring-transparent transition hover:ring-primary/50" aria-label="Menu da conta" aria-expanded={open}>
        {initials}
      </button>
      {open && (
        <div className="absolute right-0 top-full mt-2 w-60 rounded-2xl border border-line-strong bg-surface-2 p-2 shadow-2xl animate-fade-up" onClick={() => setOpen(false)}>
          <div className="border-b border-line px-3 pb-2.5 pt-1">
            <p className="truncate text-sm font-semibold">{user.name}</p>
            <p className="truncate text-xs text-subtle">{user.email}</p>
          </div>
          <div className="py-1.5">
            {user.role === "admin" && <Link href="/admin" className={`${link} text-accent`}><LayoutDashboard className="size-4" /> Painel administrativo</Link>}
            <Link href="/conta" className={link}><User className="size-4" /> Minha conta</Link>
            <Link href="/conta/biblioteca" className={link}><Download className="size-4" /> Minha biblioteca</Link>
            <Link href="/conta/pedidos" className={link}><Package className="size-4" /> Meus pedidos</Link>
            <Link href="/conta/favoritos" className={link}><Heart className="size-4" /> Favoritos</Link>
          </div>
          <form action={logoutAction} className="border-t border-line pt-1.5">
            <button className={`${link} w-full`}><LogOut className="size-4" /> Sair</button>
          </form>
        </div>
      )}
    </div>
  );
}
