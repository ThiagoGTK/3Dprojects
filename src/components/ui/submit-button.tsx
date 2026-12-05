"use client";
import { Loader2 } from "lucide-react";
import { useFormStatus } from "react-dom";

/** Botão de envio que mostra "carregando" enquanto a Server Action roda. */
export function SubmitButton({ children, className = "btn-primary", pendingText }: { children: React.ReactNode; className?: string; pendingText?: string }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className={className}>
      {pending && <Loader2 className="size-4 animate-spin" />}
      {pending && pendingText ? pendingText : children}
    </button>
  );
}
