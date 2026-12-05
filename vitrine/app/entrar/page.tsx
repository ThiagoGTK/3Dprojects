/** /entrar — precisa de login (servidor), então a vitrine explica o que existe na versão completa. */
import type { Metadata } from "next";
import { DemoOnly } from "@vitrine/components/demo-only";

export const metadata: Metadata = { title: "Entrar na sua conta", robots: { index: false } };

export default function EntrarPage() {
  return <DemoOnly title="Entrar na sua conta"><p>Na versão completa você entra com e-mail e senha, acompanha seus pedidos e baixa os arquivos comprados na sua biblioteca.</p></DemoOnly>;
}
