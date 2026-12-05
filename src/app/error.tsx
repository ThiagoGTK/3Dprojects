"use client";
/** Tela de erro amigável (erros inesperados no servidor ou no navegador). */
export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="container-x grid min-h-[60vh] place-items-center py-16 text-center">
      <div>
        <h1 className="text-2xl font-bold">Algo deu errado</h1>
        <p className="mt-2 text-muted">Tivemos um problema ao carregar esta página. Tente novamente em instantes.</p>
        <button onClick={reset} className="btn-primary mt-6">Tentar novamente</button>
      </div>
    </div>
  );
}
