import Link from "next/link";
import { ArrowRight, Code2, Lock } from "lucide-react";

/**
 * Página usada no lugar das telas que precisam de servidor (entrar, cadastro, minha conta...).
 * Explica o que existe na versão completa, para nenhum link da vitrine "não fazer nada".
 */
export function DemoOnly({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="container-x grid min-h-[60vh] place-items-center py-16">
      <div className="card w-full max-w-xl p-8 text-center">
        <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-gradient-to-br from-primary/25 to-accent/15 text-primary"><Lock className="size-6" /></span>
        <h1 className="mt-5 text-2xl font-bold">{title}</h1>
        <div className="mt-3 space-y-3 text-muted">
          {children}
          <p>Esta é a <b className="text-fg">vitrine de demonstração</b>, publicada no GitHub Pages, que hospeda apenas páginas estáticas, sem servidor nem banco de dados. Por isso contas, pagamentos e downloads estão desativados aqui.</p>
        </div>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link href="/modelos" className="btn-primary">Explorar modelos <ArrowRight className="size-4" /></Link>
          <a href="https://github.com/ThiagoGTK/3Dprojects" target="_blank" rel="noopener noreferrer" className="btn-outline"><Code2 className="size-4" /> Código no GitHub</a>
        </div>
      </div>
    </div>
  );
}
