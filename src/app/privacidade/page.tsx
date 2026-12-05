import type { Metadata } from "next";
import { StaticPage } from "@/components/ui/static-page";

export const metadata: Metadata = { title: "Política de privacidade" };

export default function PrivacyPage() {
  return (
    <StaticPage eyebrow="LGPD" title="Política de privacidade">
      <p><em>Modelo de política para revisão jurídica antes da publicação.</em></p>
      <h2>Dados que coletamos</h2>
      <ul>
        <li>Cadastro: nome, e-mail, telefone (opcional) e senha (armazenada de forma criptografada).</li>
        <li>Compras: itens adquiridos, valores e status do pagamento. Dados de cartão são tratados exclusivamente pelo Mercado Pago.</li>
        <li>Uso: registros de download (data e IP) para segurança e prevenção de fraudes.</li>
      </ul>
      <h2>Finalidade</h2>
      <p>Usamos os dados para entregar os arquivos comprados, enviar e-mails transacionais, prevenir fraudes e, com seu consentimento, enviar a newsletter.</p>
      <h2>Seus direitos</h2>
      <p>Você pode solicitar acesso, correção ou exclusão dos seus dados a qualquer momento pelo formulário de contato, conforme a Lei Geral de Proteção de Dados (Lei 13.709/2018).</p>
      <h2>Cookies</h2>
      <p>Utilizamos apenas cookies essenciais (sessão de login). O carrinho fica salvo no armazenamento local do seu navegador.</p>
    </StaticPage>
  );
}
