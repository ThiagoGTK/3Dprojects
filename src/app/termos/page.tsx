import type { Metadata } from "next";
import { StaticPage } from "@/components/ui/static-page";

export const metadata: Metadata = { title: "Termos de uso" };

export default function TermsPage() {
  return (
    <StaticPage eyebrow="Jurídico" title="Termos de uso">
      <p><em>Modelo de termos para revisão jurídica antes da publicação.</em></p>
      <h2>1. Objeto</h2>
      <p>A Forja3D comercializa licenças de uso de arquivos digitais para impressão 3D. Ao comprar, você adquire o direito de baixar e imprimir o modelo de acordo com a licença indicada na página do produto.</p>
      <h2>2. Licença de uso</h2>
      <p>Salvo indicação em contrário, a licença é pessoal e intransferível: é proibido revender, redistribuir ou compartilhar os arquivos digitais, total ou parcialmente.</p>
      <h2>3. Conta</h2>
      <p>Você é responsável pela confidencialidade da sua senha. Contas com indícios de compartilhamento ou abuso de downloads podem ser bloqueadas.</p>
      <h2>4. Pagamentos e entrega</h2>
      <p>Os pagamentos são processados pelo Mercado Pago. O acesso aos arquivos é liberado automaticamente após a confirmação do pagamento.</p>
      <h2>5. Arrependimento e reembolso</h2>
      <p>Por se tratar de conteúdo digital com entrega imediata, o reembolso é analisado caso a caso, especialmente em situações de arquivo defeituoso ou não correspondente à descrição.</p>
    </StaticPage>
  );
}
