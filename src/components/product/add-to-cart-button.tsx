"use client";
import { useRouter } from "next/navigation";
import { Check, ShoppingCart, Zap } from "lucide-react";
import { useStore, type CartItem } from "@/components/providers";
import { cn } from "@/lib/utils";

/**
 * Botões de compra.
 * variant="icon"  -> ícone pequeno nos cards
 * variant="full"  -> "Adicionar ao carrinho"
 * variant="buy"   -> "Comprar agora" (adiciona e vai direto ao carrinho/checkout)
 */
export function AddToCartButton({ item, variant = "full", className }: { item: CartItem; variant?: "icon" | "full" | "buy"; className?: string }) {
  const { add, has, toast, ready } = useStore();
  const router = useRouter();
  const inCart = ready && has(item.id);

  if (variant === "buy")
    return (
      <button type="button" className={cn("btn-primary btn-lg w-full", className)} onClick={() => { add(item); router.push("/carrinho?checkout=1"); }}>
        <Zap className="size-5" /> Comprar agora
      </button>
    );

  if (variant === "icon")
    return (
      <button
        type="button"
        aria-label={inCart ? "Já está no carrinho" : "Adicionar ao carrinho"}
        onClick={(e) => { e.preventDefault(); e.stopPropagation(); if (!inCart) { add(item); toast(`“${item.title}” adicionado ao carrinho`); } else router.push("/carrinho"); }}
        className={cn("grid size-9 place-items-center rounded-xl border transition", inCart ? "border-success/40 bg-success/15 text-success" : "border-line-strong bg-surface-3 text-fg hover:border-primary hover:bg-primary hover:text-white", className)}
      >
        {inCart ? <Check className="size-4" /> : <ShoppingCart className="size-4" />}
      </button>
    );

  return (
    <button
      type="button"
      className={cn("btn-outline btn-lg w-full", inCart && "border-success/40 text-success", className)}
      onClick={() => { if (inCart) return router.push("/carrinho"); add(item); toast(`“${item.title}” adicionado ao carrinho`); }}
    >
      {inCart ? <><Check className="size-5" /> No carrinho — ver carrinho</> : <><ShoppingCart className="size-5" /> Adicionar ao carrinho</>}
    </button>
  );
}
