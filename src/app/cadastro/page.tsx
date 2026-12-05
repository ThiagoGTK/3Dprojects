import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { AuthShell } from "@/components/auth/auth-shell";
import { RegisterForm } from "@/components/auth/forms";

export const metadata: Metadata = { title: "Criar conta", robots: { index: false } };

export default async function RegisterPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  if (await getCurrentUser()) redirect("/conta");
  return (
    <AuthShell title="Crie sua conta" subtitle="Grátis. Baixe modelos gratuitos e compre arquivos premium." footer={<>Já tem conta? <Link href={`/entrar${next ? `?next=${encodeURIComponent(next)}` : ""}`} className="font-medium text-accent hover:underline">Entrar</Link></>}>
      <RegisterForm next={next} />
    </AuthShell>
  );
}
