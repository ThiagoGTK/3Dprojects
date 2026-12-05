import { ORDER_STATUS_LABEL } from "@/lib/utils";

const STYLE: Record<string, string> = {
  paid: "bg-success/15 text-green-300",
  pending: "bg-warning/15 text-amber-300",
  failed: "bg-danger/15 text-red-300",
  cancelled: "bg-surface-3 text-muted",
  refunded: "bg-surface-3 text-muted",
};

/** Etiqueta colorida com o status do pedido. */
export function StatusBadge({ status }: { status: string }) {
  return <span className={`badge ${STYLE[status] ?? ""}`}>{ORDER_STATUS_LABEL[status] ?? status}</span>;
}
