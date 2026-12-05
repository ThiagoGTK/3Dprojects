import { desc } from "drizzle-orm";
import { Download } from "lucide-react";
import { db } from "@/db";
import { newsletterSubscribers } from "@/db/schema";
import { formatDateTime } from "@/lib/utils";

export const metadata = { title: "Newsletter" };

export default async function AdminNewsletter() {
  const list = await db.select().from(newsletterSubscribers).orderBy(desc(newsletterSubscribers.createdAt));
  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between"><h1 className="text-2xl font-bold">Newsletter <span className="text-base font-normal text-subtle">({list.length} inscritos)</span></h1><a href="/api/admin/newsletter" className="btn-outline btn-sm"><Download className="size-3.5" /> Exportar CSV</a></div>
      <div className="card divide-y divide-line">
        {list.map((s) => <div key={s.id} className="flex justify-between p-3 text-sm"><span>{s.email}</span><span className="text-subtle">{formatDateTime(s.createdAt)}</span></div>)}
      </div>
    </div>
  );
}
