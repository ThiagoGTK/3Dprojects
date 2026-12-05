"use client";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { CreditCard, Loader2, X } from "lucide-react";
import { cancelPendingOrderAction, payPendingOrderAction } from "@/app/actions/checkout";

/** Botões "Pagar agora" e "Cancelar pedido" para pedidos pendentes. */
export function PendingOrderActions({ orderId, paymentsEnabled }: { orderId: string; paymentsEnabled: boolean }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState("");
  return (
    <div className="w-full space-y-3">
      <div className="flex flex-wrap gap-3">
        <button
          className="btn-primary"
          disabled={pending || !paymentsEnabled}
          title={paymentsEnabled ? undefined : "Pagamento online em configuração"}
          onClick={() => start(async () => {
            const r = await payPendingOrderAction(orderId);
            if ("redirect" in r) window.location.href = r.redirect;
            else if ("error" in r) setError(r.error);
            else router.push("/entrar");
          })}
        >
          {pending ? <Loader2 className="size-4 animate-spin" /> : <CreditCard className="size-4" />} {paymentsEnabled ? "Pagar agora (PIX ou cartão)" : "Pagamento indisponível no momento"}
        </button>
        <button className="btn-ghost" disabled={pending} onClick={() => { if (confirm("Cancelar este pedido?")) start(async () => { await cancelPendingOrderAction(orderId); router.refresh(); }); }}>
          <X className="size-4" /> Cancelar pedido
        </button>
      </div>
      {error && <p role="alert" className="text-sm text-red-300">{error}</p>}
    </div>
  );
}
