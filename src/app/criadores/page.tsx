/** /criadores — lista de criadores/designers. */
import type { Metadata } from "next";
import Link from "next/link";
import { MapPin } from "lucide-react";
import { getPopularCreators } from "@/lib/queries";
import { compactNumber } from "@/lib/utils";

export const metadata: Metadata = { title: "Criadores", description: "Conheça os designers brasileiros que publicam modelos 3D na Forja3D." };
export const dynamic = "force-dynamic";

export default async function CreatorsPage() {
  const creators = await getPopularCreators(100);
  return (
    <div className="container-x py-10">
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">Comunidade</p>
      <h1 className="mt-1 text-3xl font-bold tracking-tight sm:text-4xl">Criadores</h1>
      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {creators.map((c) => (
          <Link key={c.id} href={`/criadores/${c.slug}`} className="card card-hover flex gap-4 p-5">
            <div className="grid size-16 shrink-0 place-items-center rounded-full text-xl font-bold text-white" style={{ background: `linear-gradient(135deg, ${c.avatarColor}, #0e0e19)` }}>{c.name.split(" ").map((w) => w[0]).slice(0, 2).join("")}</div>
            <div className="min-w-0">
              <p className="font-semibold">{c.name}</p>
              {c.location && <p className="flex items-center gap-1 text-xs text-subtle"><MapPin className="size-3" /> {c.location}</p>}
              <p className="mt-2 line-clamp-2 text-sm text-muted">{c.bio}</p>
              <p className="mt-2 text-xs text-subtle">{c.productsCount} modelos · {compactNumber(c.sales)} vendas · ★ {Number(c.rating).toFixed(1)}</p>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
