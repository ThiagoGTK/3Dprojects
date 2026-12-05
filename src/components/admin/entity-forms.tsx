"use client";
/** Formulários do admin para categorias, criadores, cupons e liberação manual de produtos. */
import Link from "next/link";
import { useActionState, useEffect, useRef } from "react";
import { grantProductAction, saveCategoryAction, saveCouponAction, saveCreatorAction } from "@/app/actions/admin";
import { FormMessage } from "@/components/ui/form-message";
import { SubmitButton } from "@/components/ui/submit-button";
import { CATEGORY_ICON_NAMES } from "@/components/ui/category-icon";

/** Limpa o formulário após criar um item novo com sucesso. */
function useResetOnSuccess(state: { success?: string } | undefined, isEdit: boolean) {
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => { if (state?.success && !isEdit) ref.current?.reset(); }, [state, isEdit]);
  return ref;
}

export function CategoryForm({ c, basePath }: { c?: { id: string; name: string; slug: string; description: string | null; icon: string | null; featured: boolean; position: number }; basePath: string }) {
  const [state, action] = useActionState(saveCategoryAction, undefined);
  const ref = useResetOnSuccess(state, !!c);
  return (
    <form ref={ref} action={action} key={c?.id ?? "new"} className="card space-y-4 p-5">
      <h2 className="font-semibold">{c ? `Editar: ${c.name}` : "Nova categoria"}</h2>
      {c && <input type="hidden" name="id" value={c.id} />}
      <div className="grid gap-3 sm:grid-cols-2">
        <div><label className="label">Nome *</label><input name="name" defaultValue={c?.name} required className="input" /></div>
        <div><label className="label">Slug (opcional)</label><input name="slug" defaultValue={c?.slug} className="input" /></div>
        <div><label className="label">Ícone</label><select name="icon" defaultValue={c?.icon ?? "Shapes"} className="input">{CATEGORY_ICON_NAMES.map((i) => <option key={i}>{i}</option>)}</select></div>
        <div><label className="label">Ordem</label><input name="position" type="number" defaultValue={c?.position ?? 0} className="input" /></div>
      </div>
      <div><label className="label">Descrição</label><input name="description" defaultValue={c?.description ?? ""} className="input" /></div>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="featured" defaultChecked={c?.featured} className="size-4 accent-[var(--color-primary)]" /> Destacar na página inicial</label>
      <FormMessage state={state} />
      <div className="flex gap-2"><SubmitButton pendingText="Salvando…">{c ? "Salvar" : "Criar categoria"}</SubmitButton>{c && <Link href={basePath} className="btn-ghost">Cancelar</Link>}</div>
    </form>
  );
}

export function CreatorForm({ c, basePath }: { c?: { id: string; name: string; slug: string; bio: string | null; location: string | null; avatarColor: string }; basePath: string }) {
  const [state, action] = useActionState(saveCreatorAction, undefined);
  const ref = useResetOnSuccess(state, !!c);
  return (
    <form ref={ref} action={action} key={c?.id ?? "new"} className="card space-y-4 p-5">
      <h2 className="font-semibold">{c ? `Editar: ${c.name}` : "Novo criador"}</h2>
      {c && <input type="hidden" name="id" value={c.id} />}
      <div className="grid gap-3 sm:grid-cols-2">
        <div><label className="label">Nome *</label><input name="name" defaultValue={c?.name} required className="input" /></div>
        <div><label className="label">Slug (opcional)</label><input name="slug" defaultValue={c?.slug} className="input" /></div>
        <div><label className="label">Cidade/UF</label><input name="location" defaultValue={c?.location ?? ""} className="input" /></div>
        <div><label className="label">Cor do avatar</label><input name="avatarColor" type="color" defaultValue={c?.avatarColor ?? "#7c3aed"} className="input h-[42px] p-1" /></div>
      </div>
      <div><label className="label">Bio</label><textarea name="bio" rows={2} defaultValue={c?.bio ?? ""} className="input" /></div>
      <FormMessage state={state} />
      <div className="flex gap-2"><SubmitButton pendingText="Salvando…">{c ? "Salvar" : "Cadastrar criador"}</SubmitButton>{c && <Link href={basePath} className="btn-ghost">Cancelar</Link>}</div>
    </form>
  );
}

type CouponData = { id: string; code: string; type: "percent" | "fixed"; value: number; minSubtotalCents: number; maxUses: number | null; onePerUser: boolean; active: boolean; startsAt: Date | null; expiresAt: Date | null };
const d = (x: Date | null) => (x ? new Date(x.getTime() - 3 * 3600e3).toISOString().slice(0, 10) : "");

export function CouponForm({ c, basePath }: { c?: CouponData; basePath: string }) {
  const [state, action] = useActionState(saveCouponAction, undefined);
  const ref = useResetOnSuccess(state, !!c);
  return (
    <form ref={ref} action={action} key={c?.id ?? "new"} className="card space-y-4 p-5">
      <h2 className="font-semibold">{c ? `Editar cupom ${c.code}` : "Novo cupom"}</h2>
      {c && <input type="hidden" name="id" value={c.id} />}
      <div className="grid gap-3 sm:grid-cols-3">
        <div><label className="label">Código *</label><input name="code" defaultValue={c?.code} required className="input font-mono uppercase" placeholder="PROMO15" /></div>
        <div><label className="label">Tipo</label><select name="type" defaultValue={c?.type ?? "percent"} className="input"><option value="percent">Percentual (%)</option><option value="fixed">Valor fixo (R$)</option></select></div>
        <div><label className="label">Valor *</label><input name="value" required defaultValue={c ? (c.type === "fixed" ? (c.value / 100).toFixed(2).replace(".", ",") : c.value) : ""} className="input" placeholder="15 ou 5,00" /></div>
        <div><label className="label">Pedido mínimo (R$)</label><input name="minSubtotal" defaultValue={c?.minSubtotalCents ? (c.minSubtotalCents / 100).toFixed(2).replace(".", ",") : ""} className="input" /></div>
        <div><label className="label">Limite de usos</label><input name="maxUses" type="number" min={1} defaultValue={c?.maxUses ?? ""} placeholder="Ilimitado" className="input" /></div>
        <div />
        <div><label className="label">Início</label><input name="startsAt" type="date" defaultValue={d(c?.startsAt ?? null)} className="input" /></div>
        <div><label className="label">Validade</label><input name="expiresAt" type="date" defaultValue={d(c?.expiresAt ?? null)} className="input" /></div>
      </div>
      <div className="flex flex-wrap gap-5 text-sm">
        <label className="flex items-center gap-2"><input type="checkbox" name="active" defaultChecked={c?.active ?? true} className="size-4 accent-[var(--color-primary)]" /> Ativo</label>
        <label className="flex items-center gap-2"><input type="checkbox" name="onePerUser" defaultChecked={c?.onePerUser ?? true} className="size-4 accent-[var(--color-primary)]" /> Uma vez por cliente</label>
      </div>
      <FormMessage state={state} />
      <div className="flex gap-2"><SubmitButton pendingText="Salvando…">{c ? "Salvar" : "Criar cupom"}</SubmitButton>{c && <Link href={basePath} className="btn-ghost">Cancelar</Link>}</div>
    </form>
  );
}

export function GrantForm({ userId, products }: { userId: string; products: { id: string; title: string }[] }) {
  const [state, action] = useActionState(grantProductAction, undefined);
  return (
    <form action={action} className="card space-y-3 p-5">
      <h2 className="font-semibold">Liberar produto manualmente</h2>
      <input type="hidden" name="userId" value={userId} />
      <select name="productId" className="input" defaultValue=""><option value="" disabled>Selecione um produto…</option>{products.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}</select>
      <FormMessage state={state} />
      <SubmitButton className="btn-outline" pendingText="Liberando…">Liberar na biblioteca</SubmitButton>
    </form>
  );
}
