"use client";
/**
 * Provedores globais do lado do cliente:
 *  - Carrinho (salvo no localStorage do navegador; os preços são SEMPRE recalculados no servidor no checkout)
 *  - Notificações "toast"
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { CheckCircle2, Info, XCircle } from "lucide-react";

export type CartItem = { id: string; slug: string; title: string; priceCents: number; image: string | null };
type Toast = { id: number; type: "success" | "error" | "info"; text: string };

type Ctx = {
  items: CartItem[];
  ready: boolean;
  add: (i: CartItem) => void;
  remove: (id: string) => void;
  clear: () => void;
  has: (id: string) => boolean;
  toast: (text: string, type?: Toast["type"]) => void;
};
const StoreContext = createContext<Ctx | null>(null);
const KEY = "f3d_cart_v1";

export function Providers({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [ready, setReady] = useState(false);
  const [toasts, setToasts] = useState<Toast[]>([]);

  // Carrega o carrinho salvo ao abrir o site
  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) setItems(JSON.parse(raw));
    } catch {}
    setReady(true);
    // Sincroniza entre abas abertas
    const onStorage = (e: StorageEvent) => e.key === KEY && setItems(JSON.parse(e.newValue ?? "[]"));
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  // Salva a cada alteração
  useEffect(() => {
    if (ready) localStorage.setItem(KEY, JSON.stringify(items));
  }, [items, ready]);

  const toast = useCallback((text: string, type: Toast["type"] = "success") => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t, { id, type, text }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3500);
  }, []);

  const value = useMemo<Ctx>(
    () => ({
      items,
      ready,
      has: (id) => items.some((i) => i.id === id),
      add: (item) =>
        setItems((cur) => {
          // Arquivo digital: não faz sentido quantidade > 1
          if (cur.some((i) => i.id === item.id)) return cur;
          return [...cur, item];
        }),
      remove: (id) => setItems((cur) => cur.filter((i) => i.id !== id)),
      clear: () => setItems([]),
      toast,
    }),
    [items, ready, toast],
  );

  return (
    <StoreContext.Provider value={value}>
      {children}
      {/* Área das notificações */}
      <div className="pointer-events-none fixed bottom-4 right-4 z-[100] flex flex-col gap-2" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className="pointer-events-auto flex min-w-64 max-w-sm animate-fade-up items-center gap-3 rounded-xl border border-line-strong bg-surface-2/95 px-4 py-3 text-sm shadow-2xl backdrop-blur">
            {t.type === "success" ? <CheckCircle2 className="size-5 shrink-0 text-success" /> : t.type === "error" ? <XCircle className="size-5 shrink-0 text-danger" /> : <Info className="size-5 shrink-0 text-accent" />}
            <span>{t.text}</span>
          </div>
        ))}
      </div>
    </StoreContext.Provider>
  );
}

export function useStore() {
  const c = useContext(StoreContext);
  if (!c) throw new Error("useStore precisa estar dentro de <Providers>");
  return c;
}
