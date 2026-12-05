"use client";
import { useSearchParams } from "next/navigation";
import { ContactForm } from "@/app/contato/contact-form";

/** Preenche o assunto a partir de ?assunto= (ex.: "Quero vender"), como na loja. */
export function ContactFormWithSubject() {
  const sp = useSearchParams();
  return <ContactForm subject={sp.get("assunto") ?? undefined} />;
}
