/** /conta/biblioteca — precisa de login (servidor), então a vitrine explica o que existe na versão completa. */
import type { Metadata } from "next";
import { DemoOnly } from "@vitrine/components/demo-only";

export const metadata: Metadata = { title: "Minha biblioteca", robots: { index: false } };

export default function ContaBibliotecaPage() {
  return <DemoOnly title="Minha biblioteca"><p>Na versão completa todos os modelos comprados ou gratuitos ficam aqui para baixar de novo quando quiser, em STL, 3MF e OBJ.</p></DemoOnly>;
}
