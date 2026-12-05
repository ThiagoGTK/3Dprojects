import Link from "next/link";
import { ArrowRight } from "lucide-react";

/** Título padrão das seções da vitrine, com link "ver todos". */
export function SectionHeader({ eyebrow, title, href, linkLabel = "Ver todos" }: { eyebrow?: string; title: string; href?: string; linkLabel?: string }) {
  return (
    <div className="mb-6 flex items-end justify-between gap-4">
      <div>
        {eyebrow && <p className="mb-1 text-xs font-semibold uppercase tracking-[0.2em] text-accent">{eyebrow}</p>}
        <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">{title}</h2>
      </div>
      {href && (
        <Link href={href} className="group hidden shrink-0 items-center gap-1 text-sm font-medium text-muted transition hover:text-fg sm:inline-flex">
          {linkLabel} <ArrowRight className="size-4 transition group-hover:translate-x-1" />
        </Link>
      )}
    </div>
  );
}
