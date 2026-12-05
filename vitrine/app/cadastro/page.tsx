/** /cadastro — precisa de login (servidor), então a vitrine explica o que existe na versão completa. */
import type { Metadata } from "next";
import { DemoOnly } from "@vitrine/components/demo-only";

export const metadata: Metadata = { title: "Criar conta", robots: { index: false } };

export default function CadastroPage() {
  return <DemoOnly title="Criar conta"><p>Na versão completa o cadastro leva menos de um minuto e você recebe um e-mail de boas-vindas.</p></DemoOnly>;
}
