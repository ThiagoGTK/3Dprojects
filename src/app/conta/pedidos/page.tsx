/** /conta/pedidos — histórico de compras. */
import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { ChevronRight, Package } from "lucide-react";
import { db } from "@/db";
import { orders } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { formatDateTime, formatPrice } from "@/lib/utils";
import { StatusBadge } from "@/components/ui/status-badge";

export default async function OrdersPage() {
  const me = await requireUser("/conta/pedidos");
  const list = await db.query.orders.findMany({ where: eq(orders.userId, me.id), orderBy: [desc(orders.createdAt)], with: { items: true } });
  return (
    <div>
      <h2 className="mb-6 text-xl font-bold">Histórico de compras</h2>
      {list.length === 0 ? (
        <div className="card flex flex-col items-center p-12 text-center"><Package className="size-12 text-subtle" /><p className="mt-4 font-semibold">Nenhum pedido ainda</p><Link href="/modelos" className="btn-primary mt-6">Explorar modelos</Link></div>
      ) : (
        <div className="space-y-3">
          {list.map((o) => (
            <Link key={o.id} href={`/conta/pedidos/${o.id}`} className="card card-hover flex items-center gap-4 p-4">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2"><span className="font-semibold">Pedido #{o.number}</span><StatusBadge status={o.status} /></div>
                <p className="mt-1 truncate text-sm text-muted">{o.items.map((i) => i.titleSnapshot).join(", ")}</p>
                <p className="mt-0.5 text-xs text-subtle">{formatDateTime(o.createdAt)}</p>
              </div>
              <span className="font-bold">{formatPrice(o.totalCents)}</span>
              <ChevronRight className="size-5 text-subtle" />
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
