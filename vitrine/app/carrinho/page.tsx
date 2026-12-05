/**
 * /carrinho — mesmo carrinho da loja (itens salvos no navegador, cupons de verdade).
 * Ao finalizar, a vitrine explica que o pagamento só existe na versão completa:
 * nenhum pedido é criado e nenhum pagamento é simulado.
 */
import type { Metadata } from "next";
import { Suspense } from "react";
import { CartView } from "@/components/cart/cart-view";

export const metadata: Metadata = { title: "Carrinho", robots: { index: false } };

export default function CartPage() {
  return (
    <div className="container-x py-10">
      <h1 className="mb-8 text-3xl font-bold tracking-tight">Carrinho</h1>
      <Suspense>
        {/* loggedIn: o botão chama o checkout (que na vitrine só mostra o aviso) em vez de ir para o login */}
        <CartView loggedIn paymentsEnabled testMode={false} />
      </Suspense>
    </div>
  );
}
