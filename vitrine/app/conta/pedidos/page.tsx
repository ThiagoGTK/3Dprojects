/** /conta/pedidos — precisa de login (servidor), então a vitrine explica o que existe na versão completa. */
import type { Metadata } from "next";
import { DemoOnly } from "@vitrine/components/demo-only";

export const metadata: Metadata = { title: "Meus pedidos", robots: { index: false } };

export default function ContaPedidosPage() {
  return <DemoOnly title="Meus pedidos"><p>Na versão completa aqui aparece o histórico de compras com status do pagamento (PIX ou cartão).</p></DemoOnly>;
}
