import { AlertCircle, CheckCircle2 } from "lucide-react";

/** Mensagem de erro/sucesso retornada pelas Server Actions. */
export type FormState = { error?: string; success?: string; fieldErrors?: Record<string, string> } | undefined;

export function FormMessage({ state }: { state: FormState }) {
  if (!state?.error && !state?.success) return null;
  const ok = Boolean(state.success);
  return (
    <div role={ok ? "status" : "alert"} className={`flex items-start gap-2 rounded-xl border px-3.5 py-2.5 text-sm ${ok ? "border-success/30 bg-success/10 text-green-300" : "border-danger/30 bg-danger/10 text-red-300"}`}>
      {ok ? <CheckCircle2 className="mt-0.5 size-4 shrink-0" /> : <AlertCircle className="mt-0.5 size-4 shrink-0" />}
      <span>{state.success ?? state.error}</span>
    </div>
  );
}
