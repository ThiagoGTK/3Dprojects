"use client";
/**
 * Favoritos da vitrine: como não há login nem banco, ficam salvos no próprio navegador
 * (localStorage). Na loja completa, ficam na tabela "favorites" do usuário logado.
 */
import { useEffect, useState } from "react";

const KEY = "f3d_vitrine_favs_v1";
const EVENT = "f3d-favs-change"; // avisa outros componentes da página que a lista mudou

export function readFavorites(): string[] {
  try { return JSON.parse(localStorage.getItem(KEY) ?? "[]"); } catch { return []; }
}

/** Liga/desliga um favorito e devolve o novo estado. */
export function toggleFavorite(id: string): boolean {
  const list = readFavorites();
  const on = !list.includes(id);
  localStorage.setItem(KEY, JSON.stringify(on ? [...list, id] : list.filter((x) => x !== id)));
  window.dispatchEvent(new Event(EVENT));
  return on;
}

/** Hook: lista de favoritos, atualizada quando muda. `ready` = já leu o navegador. */
export function useFavorites() {
  const [state, setState] = useState<{ ids: string[]; ready: boolean }>({ ids: [], ready: false });
  useEffect(() => {
    const load = () => setState({ ids: readFavorites(), ready: true });
    load();
    window.addEventListener(EVENT, load);
    window.addEventListener("storage", load); // outras abas
    return () => { window.removeEventListener(EVENT, load); window.removeEventListener("storage", load); };
  }, []);
  return state;
}
