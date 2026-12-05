import type { Metadata } from "next";
import Link from "next/link";
import { ChevronDown } from "lucide-react";

export const metadata: Metadata = { title: "Central de ajuda", description: "Dúvidas frequentes sobre compras, downloads, pagamentos e licenças de modelos 3D." };

const FAQ: [string, string][] = [
  ["Como recebo os arquivos depois da compra?", "Assim que o Mercado Pago confirma o pagamento, os arquivos são liberados automaticamente em Minha conta > Biblioteca e você recebe um e-mail de confirmação. Pagamentos via PIX costumam ser confirmados em segundos."],
  ["Quais formas de pagamento são aceitas?", "PIX e cartão de crédito (em até 12x), processados com segurança pelo Mercado Pago. Não armazenamos dados do seu cartão."],
  ["Posso baixar novamente um arquivo?", "Sim! Tudo o que você compra fica na sua biblioteca para sempre. Basta entrar na sua conta e clicar no formato desejado (STL, 3MF ou OBJ)."],
  ["Posso vender as peças impressas?", "A licença padrão é de uso pessoal. Para uso comercial, verifique a licença indicada na página do produto ou entre em contato com o criador por meio do nosso suporte."],
  ["Como uso um cupom de desconto?", "Adicione os modelos ao carrinho, digite o código no campo “Cupom de desconto” e clique em Aplicar. O desconto aparece no resumo antes de finalizar a compra."],
  ["O arquivo apresentou problema na impressão. E agora?", "Fale com a gente pelo formulário de contato informando o pedido e o problema. Analisamos e, se o arquivo estiver com defeito, solicitamos a correção ao criador ou fazemos o reembolso."],
  ["Esqueci minha senha.", "Use a opção “Esqueceu a senha?” na tela de login. Enviaremos um link válido por 1 hora para você criar uma nova senha."],
];

export default function HelpPage() {
  return (
    <div className="container-x max-w-3xl py-14">
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">Suporte</p>
      <h1 className="mt-1 text-3xl font-bold tracking-tight sm:text-4xl">Central de ajuda</h1>
      <div className="mt-8 space-y-3">
        {FAQ.map(([q, a]) => (
          <details key={q} className="card group p-5 [&_summary::-webkit-details-marker]:hidden">
            <summary className="flex cursor-pointer items-center justify-between gap-4 font-semibold">{q}<ChevronDown className="size-5 shrink-0 text-subtle transition group-open:rotate-180" /></summary>
            <p className="mt-3 text-sm leading-relaxed text-muted">{a}</p>
          </details>
        ))}
      </div>
      <div className="card mt-10 flex flex-col items-center gap-3 p-8 text-center">
        <p className="font-semibold">Não encontrou sua resposta?</p>
        <Link href="/contato" className="btn-primary">Fale com o suporte</Link>
      </div>
    </div>
  );
}
