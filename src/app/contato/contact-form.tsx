"use client";
import { useActionState } from "react";
import { sendContactAction } from "@/app/actions/engagement";
import { FormMessage } from "@/components/ui/form-message";
import { SubmitButton } from "@/components/ui/submit-button";

export function ContactForm({ subject, name, email }: { subject?: string; name?: string; email?: string }) {
  const [state, action] = useActionState(sendContactAction, undefined);
  return (
    <form action={action} className="card space-y-4 p-6">
      <div className="grid gap-4 sm:grid-cols-2">
        <div><label className="label" htmlFor="name">Nome</label><input id="name" name="name" defaultValue={name} required className="input" /></div>
        <div><label className="label" htmlFor="email">E-mail</label><input id="email" name="email" type="email" defaultValue={email} required className="input" /></div>
      </div>
      <div><label className="label" htmlFor="subject">Assunto</label><input id="subject" name="subject" defaultValue={subject} required className="input" /></div>
      <div><label className="label" htmlFor="message">Mensagem</label><textarea id="message" name="message" rows={6} required className="input" placeholder="Se for sobre um pedido, informe o número." /></div>
      <FormMessage state={state} />
      <SubmitButton pendingText="Enviando…">Enviar mensagem</SubmitButton>
    </form>
  );
}
