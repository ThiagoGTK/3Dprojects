import type { Metadata } from "next";
import { Clock, Mail, MessageCircle } from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { ContactForm } from "./contact-form";

export const metadata: Metadata = { title: "Fale conosco" };

export default async function ContactPage({ searchParams }: { searchParams: Promise<{ assunto?: string }> }) {
  const [user, sp] = await Promise.all([getCurrentUser(), searchParams]);
  return (
    <div className="container-x max-w-5xl py-14">
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">Suporte</p>
      <h1 className="mt-1 text-3xl font-bold tracking-tight sm:text-4xl">Fale conosco</h1>
      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_300px]">
        <ContactForm subject={sp.assunto} name={user?.name} email={user?.email} />
        <aside className="space-y-3">
          {[
            { i: Mail, t: "E-mail", d: "contato@forja3d.com.br" },
            { i: MessageCircle, t: "WhatsApp", d: "(11) 99999-0000" },
            { i: Clock, t: "Atendimento", d: "Segunda a sexta, 9h às 18h" },
          ].map(({ i: Icon, t, d }) => (
            <div key={t} className="card flex items-center gap-3 p-4"><Icon className="size-5 text-primary" /><div><p className="text-sm font-semibold">{t}</p><p className="text-sm text-muted">{d}</p></div></div>
          ))}
        </aside>
      </div>
    </div>
  );
}
