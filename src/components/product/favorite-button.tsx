"use client";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Heart } from "lucide-react";
import { toggleFavoriteAction } from "@/app/actions/engagement";
import { useStore } from "@/components/providers";
import { cn } from "@/lib/utils";

/** Coração de favoritar. Sem login, leva para a tela de entrar. */
export function FavoriteButton({ productId, initial = false, className, withLabel = false }: { productId: string; initial?: boolean; className?: string; withLabel?: boolean }) {
  const [fav, setFav] = useState(initial);
  const [pending, start] = useTransition();
  const router = useRouter();
  const { toast } = useStore();
  return (
    <button
      type="button"
      disabled={pending}
      aria-pressed={fav}
      aria-label={fav ? "Remover dos favoritos" : "Adicionar aos favoritos"}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        start(async () => {
          const r = await toggleFavoriteAction(productId);
          if (r.login) return router.push(`/entrar?next=${encodeURIComponent(location.pathname)}`);
          setFav(!!r.favorited);
          toast(r.favorited ? "Adicionado aos favoritos" : "Removido dos favoritos", "info");
        });
      }}
      className={cn(withLabel ? "btn-outline" : "grid size-9 place-items-center rounded-full border border-white/10 bg-black/50 backdrop-blur transition hover:scale-110", className)}
    >
      <Heart className={cn("size-4 transition", fav ? "fill-pink-500 text-pink-500" : "text-white")} />
      {withLabel && (fav ? "Favoritado" : "Favoritar")}
    </button>
  );
}
