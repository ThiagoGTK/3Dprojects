import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { Trash2 } from "lucide-react";
import { db } from "@/db";
import { products, reviews, users } from "@/db/schema";
import { deleteReviewAction } from "@/app/actions/admin";
import { ActionButton } from "@/components/admin/action-button";
import { Stars } from "@/components/ui/rating";
import { formatDate } from "@/lib/utils";

export const metadata = { title: "Avaliações" };

export default async function AdminReviews() {
  const list = await db.select({ id: reviews.id, rating: reviews.rating, comment: reviews.comment, createdAt: reviews.createdAt, user: users.name, product: products.title, slug: products.slug })
    .from(reviews).innerJoin(users, eq(users.id, reviews.userId)).innerJoin(products, eq(products.id, reviews.productId)).orderBy(desc(reviews.createdAt)).limit(200);
  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold">Avaliações e comentários</h1>
      <div className="space-y-2">
        {list.map((r) => (
          <div key={r.id} className="card flex items-start gap-4 p-4">
            <div className="flex-1">
              <div className="flex flex-wrap items-center gap-2 text-sm"><Stars value={r.rating} /><span className="font-medium">{r.user}</span><span className="text-subtle">em</span><Link href={`/modelo/${r.slug}`} className="text-accent hover:underline">{r.product}</Link><span className="text-xs text-subtle">{formatDate(r.createdAt)}</span></div>
              <p className="mt-1.5 text-sm text-muted">{r.comment}</p>
            </div>
            <ActionButton action={deleteReviewAction.bind(null, r.id)} confirm="Excluir esta avaliação?" className="btn-ghost btn-sm text-red-300"><Trash2 className="size-3.5" /></ActionButton>
          </div>
        ))}
      </div>
    </div>
  );
}
