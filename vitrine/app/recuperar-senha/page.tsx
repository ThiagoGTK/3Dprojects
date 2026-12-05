/** /recuperar-senha — precisa de login (servidor), então a vitrine explica o que existe na versão completa. */
import type { Metadata } from "next";
import { DemoOnly } from "@vitrine/components/demo-only";

export const metadata: Metadata = { title: "Recuperar senha", robots: { index: false } };

export default function RecuperarSenhaPage() {
  return <DemoOnly title="Recuperar senha"><p>Na versão completa você recebe por e-mail um link seguro (válido por 1 hora) para criar uma nova senha.</p></DemoOnly>;
}
