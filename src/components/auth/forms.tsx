"use client";
/** Formulários de autenticação (usam Server Actions com useActionState). */
import Link from "next/link";
import { useActionState, useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { forgotPasswordAction, loginAction, registerAction, resetPasswordAction } from "@/app/actions/auth";
import { FormMessage } from "@/components/ui/form-message";
import { SubmitButton } from "@/components/ui/submit-button";

function PasswordInput({ name, label, autoComplete, placeholder }: { name: string; label: string; autoComplete: string; placeholder?: string }) {
  const [show, setShow] = useState(false);
  return (
    <div>
      <label className="label" htmlFor={name}>{label}</label>
      <div className="relative">
        <input id={name} name={name} type={show ? "text" : "password"} required autoComplete={autoComplete} placeholder={placeholder} className="input pr-11" />
        <button type="button" onClick={() => setShow((s) => !s)} className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 text-subtle hover:text-fg" aria-label={show ? "Ocultar senha" : "Mostrar senha"}>
          {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
        </button>
      </div>
    </div>
  );
}

export function LoginForm({ next }: { next?: string }) {
  const [state, action] = useActionState(loginAction, undefined);
  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="next" value={next ?? "/conta"} />
      <div>
        <label className="label" htmlFor="email">E-mail</label>
        <input id="email" name="email" type="email" required autoComplete="email" placeholder="voce@email.com" className="input" />
      </div>
      <PasswordInput name="password" label="Senha" autoComplete="current-password" />
      <div className="flex justify-end"><Link href="/recuperar-senha" className="text-sm text-accent hover:underline">Esqueceu a senha?</Link></div>
      <FormMessage state={state} />
      <SubmitButton className="btn-primary w-full py-3" pendingText="Entrando…">Entrar</SubmitButton>
    </form>
  );
}

export function RegisterForm({ next }: { next?: string }) {
  const [state, action] = useActionState(registerAction, undefined);
  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="next" value={next ?? "/conta"} />
      <div>
        <label className="label" htmlFor="name">Nome completo</label>
        <input id="name" name="name" required autoComplete="name" placeholder="Seu nome" className="input" />
      </div>
      <div>
        <label className="label" htmlFor="email">E-mail</label>
        <input id="email" name="email" type="email" required autoComplete="email" placeholder="voce@email.com" className="input" />
      </div>
      <PasswordInput name="password" label="Senha" autoComplete="new-password" placeholder="Mínimo 8 caracteres, com letras e números" />
      <PasswordInput name="confirm" label="Confirmar senha" autoComplete="new-password" />
      <label className="flex items-start gap-2.5 text-sm text-muted">
        <input type="checkbox" name="terms" className="mt-0.5 size-4 accent-[var(--color-primary)]" />
        <span>Li e aceito os <Link href="/termos" target="_blank" className="text-accent hover:underline">Termos de uso</Link> e a <Link href="/privacidade" target="_blank" className="text-accent hover:underline">Política de privacidade</Link>.</span>
      </label>
      <FormMessage state={state} />
      <SubmitButton className="btn-primary w-full py-3" pendingText="Criando conta…">Criar conta</SubmitButton>
    </form>
  );
}

export function ForgotForm() {
  const [state, action] = useActionState(forgotPasswordAction, undefined);
  return (
    <form action={action} className="space-y-4">
      <div>
        <label className="label" htmlFor="email">E-mail da sua conta</label>
        <input id="email" name="email" type="email" required autoComplete="email" placeholder="voce@email.com" className="input" />
      </div>
      <FormMessage state={state} />
      <SubmitButton className="btn-primary w-full py-3" pendingText="Enviando…">Enviar link de recuperação</SubmitButton>
    </form>
  );
}

export function ResetForm({ token }: { token: string }) {
  const [state, action] = useActionState(resetPasswordAction, undefined);
  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="token" value={token} />
      <PasswordInput name="password" label="Nova senha" autoComplete="new-password" placeholder="Mínimo 8 caracteres, com letras e números" />
      <PasswordInput name="confirm" label="Confirmar nova senha" autoComplete="new-password" />
      <FormMessage state={state} />
      <SubmitButton className="btn-primary w-full py-3" pendingText="Salvando…">Salvar nova senha</SubmitButton>
    </form>
  );
}
