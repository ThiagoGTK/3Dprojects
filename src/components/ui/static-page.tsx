/** Moldura das páginas institucionais. */
export function StaticPage({ eyebrow, title, children }: { eyebrow?: string; title: string; children: React.ReactNode }) {
  return (
    <div className="container-x max-w-3xl py-14">
      {eyebrow && <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">{eyebrow}</p>}
      <h1 className="mt-1 text-3xl font-bold tracking-tight sm:text-4xl">{title}</h1>
      <div className="prose-dark mt-8">{children}</div>
    </div>
  );
}
