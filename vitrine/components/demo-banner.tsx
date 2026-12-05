import Link from "next/link";
import { Info } from "lucide-react";

/** Faixa no topo de todas as páginas avisando que é uma demonstração. */
export function DemoBanner() {
  return (
    <div className="border-b border-accent/20 bg-accent/10 text-cyan-100">
      <p className="container-x flex items-center justify-center gap-2 py-2 text-center text-xs sm:text-sm">
        <Info className="size-4 shrink-0 text-accent" />
        <span>
          <b>Vitrine de demonstração.</b> Navegue, filtre e veja os modelos em 3D. Login, pagamentos e downloads ficam na versão completa.{" "}
          <Link href="/sobre-a-demo" className="font-semibold text-accent underline-offset-2 hover:underline">Saiba mais</Link>
        </span>
      </p>
    </div>
  );
}
