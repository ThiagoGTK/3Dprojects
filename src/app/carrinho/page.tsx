/** /carrinho — carrinho e checkout. */
import type { Metadata } from "next";
import { Suspense } from "react";
import { getCurrentUser } from "@/lib/auth";
import { isMercadoPagoConfigured, isTestMode } from "@/lib/mercadopago";
import { CartView } from "@/components/cart/cart-view";

export const metadata: Metadata = { title: "Carrinho", robots: { index: false } };

export default async function CartPage() {
  const user = await getCurrentUser();
  return (
    <div className="container-x py-10">
      <h1 className="mb-8 text-3xl font-bold tracking-tight">Carrinho</h1>
      <Suspense>
        <CartView loggedIn={!!user} paymentsEnabled={isMercadoPagoConfigured()} testMode={isTestMode()} />
      </Suspense>
    </div>
  );
}
