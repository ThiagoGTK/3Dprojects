import type { Metadata } from "next";
import Link from "next/link";
import { StaticPage } from "@/components/ui/static-page";

export const metadata: Metadata = { title: "Sobre nós", description: "Conheça a Forja3D, marketplace brasileiro de arquivos para impressão 3D." };

export default function AboutPage() {
  return (
    <StaticPage eyebrow="Quem somos" title="Sobre a Forja3D">
      <p>A Forja3D nasceu da paixão por impressão 3D e da vontade de reunir, em um só lugar, os melhores modelos criados por designers brasileiros. Somos um marketplace de arquivos digitais: você compra uma vez e imprime quantas cópias quiser para uso pessoal.</p>
      <h2>Nossa missão</h2>
      <p>Valorizar criadores independentes e oferecer aos makers arquivos testados, bem documentados e prontos para imprimir — com parâmetros de impressão, material recomendado e suporte.</p>
      <h2>Por que comprar aqui</h2>
      <ul>
        <li>Download imediato após a confirmação do pagamento.</li>
        <li>Pagamento seguro com PIX ou cartão via Mercado Pago.</li>
        <li>Arquivos em STL, 3MF e OBJ, revisados antes da publicação.</li>
        <li>Biblioteca permanente: baixe novamente quando precisar.</li>
      </ul>
      <p>Quer vender seus modelos? <Link href="/contato?assunto=Quero%20vender" className="text-accent hover:underline">Fale com a gente</Link>.</p>
    </StaticPage>
  );
}
