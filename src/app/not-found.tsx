import Link from "next/link";

export default function NotFound() {
  return (
    <div className="container-x grid min-h-[60vh] place-items-center py-16 text-center">
      <div>
        <p className="text-gradient text-8xl font-extrabold">404</p>
        <h1 className="mt-4 text-2xl font-bold">Página não encontrada</h1>
        <p className="mt-2 text-muted">O modelo ou a página que você procura não existe ou foi removido.</p>
        <div className="mt-6 flex justify-center gap-3"><Link href="/" className="btn-primary">Ir para o início</Link><Link href="/modelos" className="btn-outline">Explorar modelos</Link></div>
      </div>
    </div>
  );
}
