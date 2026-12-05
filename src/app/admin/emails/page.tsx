import { desc } from "drizzle-orm";
import { db } from "@/db";
import { emailLog } from "@/db/schema";
import { formatDateTime } from "@/lib/utils";

export const metadata = { title: "E-mails enviados" };

export default async function AdminEmails() {
  const list = await db.select().from(emailLog).orderBy(desc(emailLog.createdAt)).limit(100);
  const smtp = Boolean(process.env.SMTP_HOST);
  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold">E-mails transacionais</h1>
      {!smtp && <p className="rounded-xl border border-warning/30 bg-warning/10 p-3 text-sm text-amber-200">SMTP não configurado: os e-mails abaixo foram apenas <b>registrados</b> (não enviados). Configure SMTP_HOST no .env para enviar de verdade.</p>}
      {list.map((e) => (
        <details key={e.id} className="card p-4">
          <summary className="flex cursor-pointer flex-wrap items-center gap-3 text-sm">
            <span className={`badge ${e.status === "sent" ? "bg-success/15 text-green-300" : e.status === "error" ? "bg-danger/15 text-red-300" : "bg-surface-3 text-muted"}`}>{e.status === "sent" ? "Enviado" : e.status === "error" ? "Erro" : "Registrado"}</span>
            <span className="font-medium">{e.subject}</span><span className="text-subtle">para {e.to}</span><span className="ml-auto text-xs text-subtle">{formatDateTime(e.createdAt)}</span>
          </summary>
          {e.error && <p className="mt-2 text-xs text-red-300">{e.error}</p>}
          {/* Conteúdo exibido em iframe isolado (sandbox) por segurança */}
          <iframe title={e.subject} srcDoc={e.html} sandbox="" className="mt-3 h-96 w-full rounded-xl border border-line bg-white" />
        </details>
      ))}
    </div>
  );
}
