/** Layout da área "Minha conta": exige login em todas as páginas internas. */
import type { Metadata } from "next";
import { requireUser } from "@/lib/auth";
import { AccountNav } from "@/components/account/account-nav";

export const metadata: Metadata = { title: "Minha conta", robots: { index: false } };

export default async function AccountLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  return (
    <div className="container-x py-10">
      <div className="mb-8 flex items-center gap-4">
        <span className="grid size-14 place-items-center rounded-full bg-gradient-to-br from-primary to-accent text-lg font-bold text-white">{user.name.split(" ").map((p) => p[0]).slice(0, 2).join("").toUpperCase()}</span>
        <div><p className="text-sm text-muted">Olá,</p><h1 className="text-2xl font-bold">{user.name}</h1></div>
      </div>
      <div className="grid gap-8 lg:grid-cols-[220px_1fr]">
        <aside><AccountNav /></aside>
        <div className="min-w-0">{children}</div>
      </div>
    </div>
  );
}
