"use client";
/**
 * Carrinho + checkout em uma única tela:
 *  1. Ao abrir, confere no servidor preços atuais e itens que o cliente já possui.
 *  2. Permite remover itens e aplicar cupom (validado no servidor).
 *  3. "Finalizar compra" cria o pedido no servidor e redireciona ao Mercado Pago.
 */
import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { AlertTriangle, BadgePercent, CheckCircle2, CreditCard, Loader2, Lock, QrCode, ShoppingCart, Trash2, X } from "lucide-react";
import { applyCouponAction, checkoutAction, getCartSnapshot } from "@/app/actions/checkout";
import { useStore } from "@/components/providers";
import { formatPrice } from "@/lib/utils";

type Coupon = { code: string; discountCents: number; label: string };

export function CartView({ loggedIn, paymentsEnabled, testMode }: { loggedIn: boolean; paymentsEnabled: boolean; testMode: boolean }) {
  const { items, ready, remove, add, clear, toast } = useStore();
  const router = useRouter();
  const params = useSearchParams();
  const [owned, setOwned] = useState<string[]>([]);
  const [synced, setSynced] = useState(false);
  const [code, setCode] = useState("");
  const [coupon, setCoupon] = useState<Coupon | null>(null);
  const [couponError, setCouponError] = useState("");
  const [error, setError] = useState("");
  const [couponPending, startCoupon] = useTransition();
  const [checkoutPending, startCheckout] = useTransition();

  // 1) Sincroniza com o servidor (preço atualizado, item despublicado, já comprado)
  useEffect(() => {
    if (!ready) return;
    if (!items.length) { setSynced(true); return; }
    getCartSnapshot(items.map((i) => i.id)).then((snap) => {
      const valid = new Map(snap.products.map((p) => [p.id, p]));
      for (const i of items) {
        const p = valid.get(i.id);
        if (!p) { remove(i.id); toast(`“${i.title}” não está mais disponível e foi removido.`, "info"); }
        else if (p.priceCents !== i.priceCents) { remove(i.id); add({ ...i, priceCents: p.priceCents, title: p.title }); }
      }
      setOwned(snap.owned);
      setSynced(true);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready]);

  const buyable = items.filter((i) => !owned.includes(i.id));
  const subtotal = buyable.reduce((t, i) => t + i.priceCents, 0);
  const discount = coupon ? Math.min(coupon.discountCents, subtotal) : 0;
  const total = subtotal - discount;

  // Se o carrinho mudar, o cupom precisa ser revalidado
  useEffect(() => { setCoupon(null); }, [items.length]);

  function applyCoupon(e: React.FormEvent) {
    e.preventDefault();
    setCouponError("");
    startCoupon(async () => {
      const r = await applyCouponAction(code, buyable.map((i) => i.id));
      if (r.ok) { setCoupon({ code: r.code, discountCents: r.discountCents, label: r.label }); toast(`Cupom ${r.code} aplicado!`); }
      else { setCoupon(null); setCouponError(r.error); }
    });
  }

  function finish() {
    setError("");
    if (!loggedIn) return router.push("/entrar?next=/carrinho");
    startCheckout(async () => {
      const r = await checkoutAction(buyable.map((i) => i.id), coupon?.code);
      if ("login" in r) return router.push("/entrar?next=/carrinho");
      if ("error" in r) return setError(r.error);
      clear();
      if (r.redirect.startsWith("http")) window.location.href = r.redirect; // Mercado Pago
      else router.push(r.redirect);
    });
  }

  if (!ready || !synced) return <div className="grid gap-6 lg:grid-cols-[1fr_380px]"><div className="skeleton h-64" /><div className="skeleton h-80" /></div>;

  if (!items.length)
    return (
      <div className="card flex flex-col items-center px-6 py-20 text-center">
        <span className="grid size-20 place-items-center rounded-full bg-surface-3"><ShoppingCart className="size-9 text-subtle" /></span>
        <h2 className="mt-5 text-xl font-semibold">Seu carrinho está vazio</h2>
        <p className="mt-1 text-muted">Explore milhares de modelos e encontre o próximo projeto para imprimir.</p>
        <Link href="/modelos" className="btn-primary mt-6">Explorar modelos</Link>
      </div>
    );

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
      <section className="space-y-3">
        {items.map((i) => {
          const isOwned = owned.includes(i.id);
          return (
            <div key={i.id} className={`card flex items-center gap-4 p-3 sm:p-4 ${isOwned ? "opacity-60" : ""}`}>
              <Link href={`/modelo/${i.slug}`} className="relative aspect-[4/3] w-24 shrink-0 overflow-hidden rounded-xl bg-surface-2 sm:w-32">
                {i.image && <Image src={i.image} alt={i.title} fill sizes="128px" className="object-cover" />}
              </Link>
              <div className="min-w-0 flex-1">
                <Link href={`/modelo/${i.slug}`} className="line-clamp-2 font-semibold hover:text-accent">{i.title}</Link>
                <p className="mt-1 text-xs text-subtle">Arquivo digital · STL / 3MF / OBJ</p>
                {isOwned && <p className="mt-1 flex items-center gap-1 text-xs text-success"><CheckCircle2 className="size-3.5" /> Você já possui este modelo — não será cobrado</p>}
              </div>
              <p className="font-bold">{i.priceCents === 0 ? "Grátis" : formatPrice(i.priceCents)}</p>
              <button onClick={() => remove(i.id)} className="btn-ghost p-2" aria-label={`Remover ${i.title}`}><Trash2 className="size-4" /></button>
            </div>
          );
        })}
        <div className="flex justify-between pt-1">
          <Link href="/modelos" className="btn-ghost btn-sm">← Continuar comprando</Link>
          <button onClick={() => clear()} className="btn-ghost btn-sm">Esvaziar carrinho</button>
        </div>
      </section>

      <aside className="card h-fit space-y-5 p-5 lg:sticky lg:top-24">
        <h2 className="text-lg font-bold">Resumo do pedido</h2>
        {/* Cupom */}
        {coupon ? (
          <div className="flex items-center gap-2 rounded-xl border border-success/30 bg-success/10 px-3 py-2.5 text-sm">
            <BadgePercent className="size-4 text-success" />
            <span className="flex-1"><b className="font-mono">{coupon.code}</b> · {coupon.label}</span>
            <button onClick={() => { setCoupon(null); setCode(""); }} aria-label="Remover cupom"><X className="size-4" /></button>
          </div>
        ) : (
          <form onSubmit={applyCoupon}>
            <label className="label" htmlFor="coupon">Cupom de desconto</label>
            <div className="flex gap-2">
              <input id="coupon" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="Ex.: BEMVINDO10" className="input font-mono uppercase" />
              <button className="btn-outline shrink-0" disabled={!code || couponPending}>{couponPending ? <Loader2 className="size-4 animate-spin" /> : "Aplicar"}</button>
            </div>
            {couponError && <p className="mt-1.5 text-xs text-red-300">{couponError}</p>}
          </form>
        )}
        <dl className="space-y-2 border-t border-line pt-4 text-sm">
          <div className="flex justify-between text-muted"><dt>Subtotal ({buyable.length} {buyable.length === 1 ? "item" : "itens"})</dt><dd>{formatPrice(subtotal)}</dd></div>
          {discount > 0 && <div className="flex justify-between text-success"><dt>Desconto</dt><dd>− {formatPrice(discount)}</dd></div>}
          <div className="flex justify-between border-t border-line pt-3 text-lg font-bold"><dt>Total</dt><dd>{formatPrice(total)}</dd></div>
        </dl>

        {!paymentsEnabled && total > 0 && (
          <p className="flex gap-2 rounded-xl border border-warning/30 bg-warning/10 p-3 text-xs text-amber-200">
            <AlertTriangle className="size-4 shrink-0" />
            O pagamento online está em configuração. Seu pedido será registrado como “aguardando pagamento” e você será avisado quando puder concluir.
          </p>
        )}
        {paymentsEnabled && testMode && (
          <p className="rounded-xl border border-accent/30 bg-accent/10 p-3 text-xs text-cyan-200">Ambiente de TESTES do Mercado Pago: use cartões e contas de teste, nenhuma cobrança real será feita.</p>
        )}
        {error && <p role="alert" className="rounded-xl border border-danger/30 bg-danger/10 p-3 text-sm text-red-300">{error}</p>}

        <button onClick={finish} disabled={checkoutPending || buyable.length === 0} className="btn-primary btn-lg w-full" autoFocus={params.get("checkout") === "1"}>
          {checkoutPending ? <Loader2 className="size-5 animate-spin" /> : <Lock className="size-5" />}
          {total === 0 ? "Finalizar e baixar" : loggedIn ? "Finalizar compra" : "Entrar para finalizar"}
        </button>
        <div className="flex items-center justify-center gap-4 text-xs text-subtle">
          <span className="flex items-center gap-1"><QrCode className="size-4" /> PIX</span>
          <span className="flex items-center gap-1"><CreditCard className="size-4" /> Cartão em até 12x</span>
          <span className="flex items-center gap-1"><Lock className="size-4" /> Mercado Pago</span>
        </div>
      </aside>
    </div>
  );
}
