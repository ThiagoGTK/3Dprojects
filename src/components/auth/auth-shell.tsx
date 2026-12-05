import Link from "next/link";

/** Moldura visual das telas de autenticação. */
export function AuthShell({ title, subtitle, children, footer }: { title: string; subtitle?: string; children: React.ReactNode; footer?: React.ReactNode }) {
  return (
    <div className="relative grid min-h-[calc(100vh-4rem)] place-items-center overflow-hidden px-4 py-12">
      <div className="absolute left-1/2 top-0 size-[600px] -translate-x-1/2 rounded-full bg-primary/15 blur-[120px]" />
      <div className="relative w-full max-w-md animate-fade-up">
        <div className="card glow p-7 sm:p-8">
          <h1 className="text-2xl font-bold">{title}</h1>
          {subtitle && <p className="mt-1 text-sm text-muted">{subtitle}</p>}
          <div className="mt-6">{children}</div>
        </div>
        {footer && <p className="mt-6 text-center text-sm text-muted">{footer}</p>}
        <p className="mt-3 text-center text-xs text-subtle"><Link href="/" className="hover:text-fg">← Voltar para a loja</Link></p>
      </div>
    </div>
  );
}
