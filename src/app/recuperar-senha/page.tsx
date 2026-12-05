import type { Metadata } from "next";
import Link from "next/link";
import { AuthShell } from "@/components/auth/auth-shell";
import { ForgotForm } from "@/components/auth/forms";

export const metadata: Metadata = { title: "Recuperar senha", robots: { index: false } };

export default function ForgotPage() {
  return (
    <AuthShell title="Recuperar senha" subtitle="Enviaremos um link para você criar uma nova senha." footer={<>Lembrou a senha? <Link href="/entrar" className="font-medium text-accent hover:underline">Entrar</Link></>}>
      <ForgotForm />
    </AuthShell>
  );
}
