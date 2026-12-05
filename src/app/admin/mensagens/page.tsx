import { desc } from "drizzle-orm";
import { db } from "@/db";
import { contactMessages } from "@/db/schema";
import { markMessageReadAction } from "@/app/actions/admin";
import { ActionButton } from "@/components/admin/action-button";
import { formatDateTime } from "@/lib/utils";

export const metadata = { title: "Mensagens" };

export default async function AdminMessages() {
  const list = await db.select().from(contactMessages).orderBy(desc(contactMessages.createdAt)).limit(200);
  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold">Mensagens de contato</h1>
      {list.length === 0 && <p className="card p-8 text-center text-muted">Nenhuma mensagem recebida.</p>}
      {list.map((m) => (
        <article key={m.id} className={`card p-5 ${m.read ? "opacity-70" : "border-primary/40"}`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div><p className="font-semibold">{m.subject}</p><p className="text-xs text-subtle">{m.name} · <a href={`mailto:${m.email}?subject=Re: ${encodeURIComponent(m.subject)}`} className="text-accent hover:underline">{m.email}</a> · {formatDateTime(m.createdAt)}</p></div>
            <div className="flex gap-2">
              <a href={`mailto:${m.email}?subject=Re: ${encodeURIComponent(m.subject)}`} className="btn-outline btn-sm">Responder</a>
              <ActionButton action={markMessageReadAction.bind(null, m.id, !m.read)} className="btn-ghost btn-sm">{m.read ? "Marcar como não lida" : "Marcar como lida"}</ActionButton>
            </div>
          </div>
          <p className="mt-3 whitespace-pre-wrap text-sm text-muted">{m.message}</p>
        </article>
      ))}
    </div>
  );
}
