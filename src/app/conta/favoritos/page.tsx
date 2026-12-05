/** /conta/favoritos — modelos favoritados. */
import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { Heart } from "lucide-react";
import { db } from "@/db";
import { favorites } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { getCardsByIds } from "@/lib/queries";
import { ProductGrid } from "@/components/product/product-card";

export default async function FavoritesPage() {
  const me = await requireUser("/conta/favoritos");
  const rows = await db.select({ id: favorites.productId }).from(favorites).where(eq(favorites.userId, me.id)).orderBy(desc(favorites.createdAt));
  const ids = rows.map((r) => r.id);
  const cards = (await getCardsByIds(ids)).sort((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id));
  return (
    <div>
      <h2 className="mb-6 text-xl font-bold">Meus favoritos</h2>
      {cards.length ? <ProductGrid items={cards} favorites={ids} cols={3} /> : (
        <div className="card flex flex-col items-center p-12 text-center"><Heart className="size-12 text-subtle" /><p className="mt-4 font-semibold">Nenhum favorito ainda</p><p className="mt-1 text-sm text-muted">Toque no coração dos modelos para salvá-los aqui.</p><Link href="/modelos" className="btn-primary mt-6">Explorar modelos</Link></div>
      )}
    </div>
  );
}
