/** /conta — precisa de login (servidor), então a vitrine explica o que existe na versão completa. */
import type { Metadata } from "next";
import { DemoOnly } from "@vitrine/components/demo-only";

export const metadata: Metadata = { title: "Minha conta", robots: { index: false } };

export default function ContaPage() {
  return <DemoOnly title="Minha conta"><p>Na versão completa esta área mostra seus dados, pedidos, biblioteca de downloads e favoritos.</p></DemoOnly>;
}
