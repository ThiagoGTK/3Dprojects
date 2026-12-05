import type { Metadata } from "next";
import Link from "next/link";
import { AuthShell } from "@/components/auth/auth-shell";
import { ResetForm } from "@/components/auth/forms";

export const metadata: Metadata = { title: "Redefinir senha", robots: { index: false } };

export default async function ResetPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token } = await searchParams;
  return (
    <AuthShell title="Criar nova senha" subtitle="Escolha uma senha forte que você não usa em outros sites.">
      {token ? <ResetForm token={token} /> : <p className="text-sm text-muted">Link inválido. <Link href="/recuperar-senha" className="text-accent hover:underline">Solicite um novo</Link>.</p>}
    </AuthShell>
  );
}
