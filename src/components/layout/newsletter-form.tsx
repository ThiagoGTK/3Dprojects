"use client";
import { useActionState } from "react";
import { Send } from "lucide-react";
import { subscribeNewsletterAction } from "@/app/actions/engagement";
import { FormMessage } from "@/components/ui/form-message";
import { SubmitButton } from "@/components/ui/submit-button";

/** Formulário de newsletter (usado na home). */
export function NewsletterForm() {
  const [state, action] = useActionState(subscribeNewsletterAction, undefined);
  return (
    <form action={action} className="w-full space-y-3">
      <div className="flex flex-col gap-2 sm:flex-row">
        <input name="email" type="email" required placeholder="seu@email.com" className="input flex-1 py-3" aria-label="Seu e-mail" />
        <SubmitButton className="btn-primary px-6 py-3" pendingText="Enviando…"><Send className="size-4" /> Quero receber</SubmitButton>
      </div>
      <FormMessage state={state} />
    </form>
  );
}
