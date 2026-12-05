"use client";
/** Botão que executa uma Server Action (com confirmação opcional) e atualiza a página. */
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { Loader2 } from "lucide-react";
import { useStore } from "@/components/providers";

export function ActionButton({ action, confirm: confirmText, children, className = "btn-outline btn-sm", success, title }: { action: () => Promise<unknown>; confirm?: string; children: React.ReactNode; className?: string; success?: string; title?: string }) {
  const [pending, start] = useTransition();
  const router = useRouter();
  const { toast } = useStore();
  return (
    <button
      type="button"
      title={title}
      disabled={pending}
      className={className}
      onClick={() => {
        if (confirmText && !confirm(confirmText)) return;
        start(async () => {
          try {
            await action();
            if (success) toast(success);
            router.refresh();
          } catch (e) {
            // redirect() de Server Action lança um erro especial que deve ser propagado
            if ((e as { digest?: string })?.digest?.startsWith("NEXT_REDIRECT")) throw e;
            toast("Não foi possível concluir a ação.", "error");
          }
        });
      }}
    >
      {pending && <Loader2 className="size-3.5 animate-spin" />}
      {children}
    </button>
  );
}
