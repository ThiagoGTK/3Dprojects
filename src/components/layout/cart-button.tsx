"use client";
import Link from "next/link";
import { ShoppingCart } from "lucide-react";
import { useStore } from "@/components/providers";

/** Ícone do carrinho com contador de itens. */
export function CartButton() {
  const { items, ready } = useStore();
  return (
    <Link href="/carrinho" className="btn-ghost relative p-2.5" aria-label={`Carrinho (${items.length} itens)`}>
      <ShoppingCart className="size-5" />
      {ready && items.length > 0 && (
        <span className="absolute -right-0.5 -top-0.5 grid size-5 place-items-center rounded-full bg-gradient-to-r from-primary to-accent text-[10px] font-bold text-white">{items.length}</span>
      )}
    </Link>
  );
}
