/** /conta — dados pessoais e resumo da conta. */
import Link from "next/link";
import { eq, sql } from "drizzle-orm";
import { CheckCircle2, Download, Heart, Package } from "lucide-react";
import { db } from "@/db";
import { entitlements, favorites, orders, users } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { PasswordForm, ProfileForm } from "@/components/account/profile-forms";

export default async function AccountPage({ searchParams }: { searchParams: Promise<{ senha?: string }> }) {
  const me = await requireUser();
  const sp = await searchParams;
  const [[u], [lib], [ord], [fav]] = await Promise.all([
    db.select().from(users).where(eq(users.id, me.id)),
    db.select({ n: sql<number>`count(*)::int` }).from(entitlements).where(eq(entitlements.userId, me.id)),
    db.select({ n: sql<number>`count(*)::int` }).from(orders).where(eq(orders.userId, me.id)),
    db.select({ n: sql<number>`count(*)::int` }).from(favorites).where(eq(favorites.userId, me.id)),
  ]);
  return (
    <div className="space-y-6">
      {sp.senha === "redefinida" && <p className="flex items-center gap-2 rounded-xl border border-success/30 bg-success/10 p-3 text-sm text-green-300"><CheckCircle2 className="size-4" /> Senha redefinida com sucesso. Você já está conectado.</p>}
      <div className="grid gap-4 sm:grid-cols-3">
        {[
          { href: "/conta/biblioteca", icon: Download, n: lib.n, l: "modelos na biblioteca" },
          { href: "/conta/pedidos", icon: Package, n: ord.n, l: "pedidos realizados" },
          { href: "/conta/favoritos", icon: Heart, n: fav.n, l: "favoritos" },
        ].map(({ href, icon: Icon, n, l }) => (
          <Link key={href} href={href} className="card card-hover flex items-center gap-4 p-5">
            <span className="grid size-11 place-items-center rounded-xl bg-primary/15 text-primary"><Icon className="size-5" /></span>
            <span><span className="block text-2xl font-bold">{n}</span><span className="text-sm text-muted">{l}</span></span>
          </Link>
        ))}
      </div>
      <ProfileForm user={{ name: u.name, email: u.email, phone: u.phone, bio: u.bio }} />
      <PasswordForm />
    </div>
  );
}
