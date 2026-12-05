/**
 * /conta/biblioteca — arquivos adquiridos. Cada botão aponta para /api/download/:id,
 * que verifica a permissão do usuário antes de entregar o arquivo.
 */
import Image from "next/image";
import Link from "next/link";
import { asc, desc, eq } from "drizzle-orm";
import { CheckCircle2, Download, FolderOpen } from "lucide-react";
import { db } from "@/db";
import { entitlements, productFiles, productImages } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { formatBytes, formatDate } from "@/lib/utils";

const SOURCE = { purchase: "Comprado", free: "Gratuito", admin: "Liberado pela loja" } as const;

export default async function LibraryPage({ searchParams }: { searchParams: Promise<{ adicionado?: string }> }) {
  const me = await requireUser("/conta/biblioteca");
  const sp = await searchParams;
  const items = await db.query.entitlements.findMany({
    where: eq(entitlements.userId, me.id),
    orderBy: [desc(entitlements.createdAt)],
    with: {
      product: {
        columns: { id: true, slug: true, title: true },
        with: { images: { orderBy: [asc(productImages.position)], limit: 1 }, files: { orderBy: [asc(productFiles.format)] } },
      },
    },
  });

  return (
    <div>
      <h2 className="mb-1 text-xl font-bold">Minha biblioteca</h2>
      <p className="mb-6 text-sm text-muted">Baixe seus arquivos quantas vezes precisar.</p>
      {sp.adicionado && <p className="mb-4 flex items-center gap-2 rounded-xl border border-success/30 bg-success/10 p-3 text-sm text-green-300"><CheckCircle2 className="size-4" /> Modelo adicionado à sua biblioteca. Bons prints!</p>}
      {items.length === 0 ? (
        <div className="card flex flex-col items-center p-12 text-center">
          <FolderOpen className="size-12 text-subtle" />
          <p className="mt-4 font-semibold">Sua biblioteca está vazia</p>
          <p className="mt-1 text-sm text-muted">Compre um modelo ou baixe um gratuito para começar.</p>
          <Link href="/modelos" className="btn-primary mt-6">Explorar modelos</Link>
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((e) => (
            <article key={e.id} id={e.product.slug} className="card flex scroll-mt-24 flex-col gap-4 p-4 sm:flex-row sm:items-center">
              <Link href={`/modelo/${e.product.slug}`} className="relative aspect-[4/3] w-full shrink-0 overflow-hidden rounded-xl bg-surface-2 sm:w-36">
                {e.product.images[0] && <Image src={e.product.images[0].url} alt={e.product.title} fill sizes="144px" className="object-cover" />}
              </Link>
              <div className="min-w-0 flex-1">
                <Link href={`/modelo/${e.product.slug}`} className="font-semibold hover:text-accent">{e.product.title}</Link>
                <p className="mt-0.5 text-xs text-subtle">{SOURCE[e.source]} em {formatDate(e.createdAt)}</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {e.product.files.map((f) => (
                    <a key={f.id} href={`/api/download/${f.id}`} className="btn-outline btn-sm" download>
                      <Download className="size-3.5" /> {f.format} <span className="text-subtle">({formatBytes(f.sizeBytes)})</span>
                    </a>
                  ))}
                  {e.product.files.length === 0 && <span className="text-xs text-subtle">Arquivos em preparação pelo criador.</span>}
                </div>
              </div>
              <Link href={`/modelo/${e.product.slug}#avaliacoes`} className="btn-ghost btn-sm self-start sm:self-center">Avaliar</Link>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
