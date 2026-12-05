/** /sobre-a-demo — explica o que funciona na vitrine e o que existe na versão completa. */
import type { Metadata } from "next";
import Link from "next/link";
import { Check, X } from "lucide-react";

export const metadata: Metadata = { title: "Sobre esta demonstração" };

const works = [
  "Vitrine completa: home, categorias, criadores e página de cada modelo",
  "Busca com autocompletar (ignora acentos e tolera erros de digitação)",
  "Filtros por tipo, preço, avaliação e categoria, ordenação e paginação",
  "Visualizador 3D interativo (gire, dê zoom e troque a cor)",
  "Carrinho com cupons de desconto (experimente BEMVINDO10)",
  "Favoritos (salvos neste navegador)",
];
const full = [
  "Cadastro, login, recuperação de senha e área do cliente",
  "Pagamento com PIX e cartão via Mercado Pago",
  "Liberação automática e download protegido dos arquivos STL, 3MF e OBJ",
  "Avaliações de compradores, newsletter, contato e e-mails de confirmação",
  "Painel administrativo com produtos, pedidos, cupons, usuários e gráficos de faturamento",
];

export default function AboutDemoPage() {
  return (
    <div className="container-x max-w-4xl py-14">
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">Demonstração</p>
      <h1 className="mt-1 text-3xl font-bold tracking-tight sm:text-4xl">Sobre esta vitrine</h1>
      <p className="mt-4 text-muted">
        Este site é a versão de demonstração da Forja3D, publicada no GitHub Pages. O GitHub Pages hospeda só páginas estáticas, sem servidor nem banco de dados,
        então aqui você vê toda a parte de navegação da loja. Os produtos, criadores e avaliações são fictícios, e os modelos 3D foram gerados por código.
      </p>
      <div className="mt-8 grid gap-4 md:grid-cols-2">
        <section className="card p-6">
          <h2 className="font-bold">Funciona aqui</h2>
          <ul className="mt-4 space-y-2.5 text-sm text-muted">{works.map((t) => <li key={t} className="flex gap-2"><Check className="mt-0.5 size-4 shrink-0 text-success" />{t}</li>)}</ul>
        </section>
        <section className="card p-6">
          <h2 className="font-bold">Só na versão completa</h2>
          <ul className="mt-4 space-y-2.5 text-sm text-muted">{full.map((t) => <li key={t} className="flex gap-2"><X className="mt-0.5 size-4 shrink-0 text-subtle" />{t}</li>)}</ul>
        </section>
      </div>
      <p className="mt-8 text-sm text-muted">
        A versão completa usa Next.js, PostgreSQL e Mercado Pago, e pode ser publicada na Vercel com o Supabase. O passo a passo está no{" "}
        <a href="https://github.com/ThiagoGTK/3Dprojects#readme" target="_blank" rel="noopener noreferrer" className="text-accent hover:underline">README do projeto</a>.
      </p>
      <Link href="/modelos" className="btn-primary mt-6">Explorar modelos</Link>
    </div>
  );
}
