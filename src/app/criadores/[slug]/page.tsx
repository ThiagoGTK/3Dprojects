/** /criadores/[slug] — perfil do criador com seus modelos. */
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { MapPin } from "lucide-react";
import { getCreatorBySlug } from "@/lib/queries";
import { CatalogView, type SearchParams } from "@/components/catalog/catalog-view";

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<SearchParams> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const c = await getCreatorBySlug((await params).slug);
  return c ? { title: `${c.name} — modelos 3D`, description: c.bio ?? undefined } : { title: "Criador não encontrado" };
}

export default async function CreatorPage({ params, searchParams }: Props) {
  const c = await getCreatorBySlug((await params).slug);
  if (!c) notFound();
  return (
    <div className="container-x py-10">
      <header className="card relative mb-10 overflow-hidden p-8">
        <div className="absolute inset-0 opacity-30" style={{ background: `radial-gradient(circle at 10% 50%, ${c.avatarColor}, transparent 60%)` }} />
        <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center">
          <div className="grid size-24 place-items-center rounded-full text-3xl font-bold text-white ring-4 ring-surface-3" style={{ background: `linear-gradient(135deg, ${c.avatarColor}, #0e0e19)` }}>{c.name.split(" ").map((w) => w[0]).slice(0, 2).join("")}</div>
          <div>
            <h1 className="text-3xl font-bold">{c.name}</h1>
            {c.location && <p className="mt-1 flex items-center gap-1 text-sm text-muted"><MapPin className="size-4" /> {c.location}</p>}
            {c.bio && <p className="mt-3 max-w-2xl text-muted">{c.bio}</p>}
          </div>
        </div>
      </header>
      <CatalogView searchParams={await searchParams} basePath={`/criadores/${c.slug}`} fixed={{ creator: c.slug }} />
    </div>
  );
}
