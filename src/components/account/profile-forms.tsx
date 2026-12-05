"use client";
import { useActionState } from "react";
import { changePasswordAction, updateProfileAction } from "@/app/actions/account";
import { FormMessage } from "@/components/ui/form-message";
import { SubmitButton } from "@/components/ui/submit-button";

export function ProfileForm({ user }: { user: { name: string; email: string; phone: string | null; bio: string | null } }) {
  const [state, action] = useActionState(updateProfileAction, undefined);
  return (
    <form action={action} className="card space-y-4 p-6">
      <h2 className="text-lg font-semibold">Informações pessoais</h2>
      <div className="grid gap-4 sm:grid-cols-2">
        <div><label className="label" htmlFor="name">Nome</label><input id="name" name="name" defaultValue={user.name} required className="input" /></div>
        <div><label className="label" htmlFor="email">E-mail</label><input id="email" name="email" type="email" defaultValue={user.email} required className="input" /></div>
        <div><label className="label" htmlFor="phone">Telefone (opcional)</label><input id="phone" name="phone" defaultValue={user.phone ?? ""} placeholder="(11) 90000-0000" className="input" /></div>
      </div>
      <div><label className="label" htmlFor="bio">Sobre você (opcional)</label><textarea id="bio" name="bio" defaultValue={user.bio ?? ""} rows={3} maxLength={500} placeholder="Qual impressora você usa? O que gosta de imprimir?" className="input" /></div>
      <FormMessage state={state} />
      <SubmitButton pendingText="Salvando…">Salvar alterações</SubmitButton>
    </form>
  );
}

export function PasswordForm() {
  const [state, action] = useActionState(changePasswordAction, undefined);
  return (
    <form action={action} className="card space-y-4 p-6">
      <h2 className="text-lg font-semibold">Alterar senha</h2>
      <div className="grid gap-4 sm:grid-cols-3">
        <div><label className="label" htmlFor="current">Senha atual</label><input id="current" name="current" type="password" required autoComplete="current-password" className="input" /></div>
        <div><label className="label" htmlFor="password">Nova senha</label><input id="password" name="password" type="password" required autoComplete="new-password" className="input" /></div>
        <div><label className="label" htmlFor="confirm">Confirmar</label><input id="confirm" name="confirm" type="password" required autoComplete="new-password" className="input" /></div>
      </div>
      <FormMessage state={state} />
      <SubmitButton className="btn-outline" pendingText="Alterando…">Alterar senha</SubmitButton>
    </form>
  );
}
