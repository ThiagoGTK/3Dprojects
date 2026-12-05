/** /criadores/[slug] — perfil do criador com seus modelos (uma página por criador). */
import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { MapPin } from "lucide-react";
import { CREATORS, getCreatorBySlug } from "@vitrine/lib/data";
import { CatalogClient, CatalogSkeleton } from "@vitrine/components/catalog-client";

type Props = { params: Promise<{ slug: string }> };

export const generateStaticParams = () => CREATORS.map((c) => ({ slug: c.slug }));
export const dynamicParams = false;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const c = getCreatorBySlug((await params).slug);
  return c ? { title: `${c.name} — modelos 3D`, description: c.bio ?? undefined } : { title: "Criador não encontrado" };
}

export default async function CreatorPage({ params }: Props) {
  const c = getCreatorBySlug((await params).slug);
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
      <Suspense fallback={<CatalogSkeleton />}><CatalogClient fixed={{ creator: c.slug }} /></Suspense>
    </div>
  );
}
