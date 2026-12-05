import Link from "next/link";
import { Mail, MessageCircle, ShieldCheck, Zap, Lock } from "lucide-react";

/* Ícones de marca desenhados em SVG (a biblioteca de ícones não inclui logotipos de marcas) */
const Instagram = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={className} aria-hidden><rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.5" cy="6.5" r="1" fill="currentColor" /></svg>
);
const Youtube = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={className} aria-hidden><rect x="2" y="5" width="20" height="14" rx="4" /><path d="m10 9 5 3-5 3z" fill="currentColor" /></svg>
);
import { Logo } from "@/components/ui/logo";

/** Rodapé completo: newsletter, links institucionais, suporte e redes sociais. */
export function Footer() {
  const col = "space-y-2.5 text-sm text-muted";
  const a = "transition hover:text-fg";
  return (
    <footer className="mt-24 border-t border-line bg-surface/40">
      {/* Selos de confiança */}
      <div className="border-b border-line">
        <div className="container-x grid gap-6 py-8 sm:grid-cols-3">
          {[
            { i: Zap, t: "Download imediato", d: "Arquivos liberados assim que o pagamento é aprovado." },
            { i: Lock, t: "Pagamento seguro", d: "PIX e cartão processados pelo Mercado Pago." },
            { i: ShieldCheck, t: "Modelos testados", d: "Arquivos revisados e com parâmetros de impressão." },
          ].map(({ i: Icon, t, d }) => (
            <div key={t} className="flex items-start gap-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary"><Icon className="size-5" /></span>
              <div><p className="font-semibold">{t}</p><p className="text-sm text-muted">{d}</p></div>
            </div>
          ))}
        </div>
      </div>
      <div className="container-x grid gap-10 py-12 md:grid-cols-2 lg:grid-cols-5">
        <div className="lg:col-span-2">
          <Logo />
          <p className="mt-4 max-w-sm text-sm text-muted">O marketplace brasileiro de arquivos digitais para impressão 3D. Encontre, compre e baixe modelos STL, 3MF e OBJ prontos para imprimir.</p>
          <div className="mt-5 flex gap-2">
            <a href="https://instagram.com" target="_blank" rel="noopener noreferrer" aria-label="Instagram" className="btn-outline p-2.5"><Instagram className="size-4" /></a>
            <a href="https://youtube.com" target="_blank" rel="noopener noreferrer" aria-label="YouTube" className="btn-outline p-2.5"><Youtube className="size-4" /></a>
            <a href="https://wa.me/5511999990000" target="_blank" rel="noopener noreferrer" aria-label="WhatsApp" className="btn-outline p-2.5"><MessageCircle className="size-4" /></a>
            <a href="mailto:contato@forja3d.com.br" aria-label="E-mail" className="btn-outline p-2.5"><Mail className="size-4" /></a>
          </div>
        </div>
        <div>
          <p className="mb-4 font-semibold">Loja</p>
          <ul className={col}>
            <li><Link className={a} href="/modelos">Todos os modelos</Link></li>
            <li><Link className={a} href="/modelos?ordem=mais-vendidos">Mais vendidos</Link></li>
            <li><Link className={a} href="/modelos?ordem=recentes">Lançamentos</Link></li>
            <li><Link className={a} href="/modelos?preco=gratis">Modelos gratuitos</Link></li>
            <li><Link className={a} href="/categorias">Categorias</Link></li>
            <li><Link className={a} href="/criadores">Criadores</Link></li>
          </ul>
        </div>
        <div>
          <p className="mb-4 font-semibold">Suporte</p>
          <ul className={col}>
            <li><Link className={a} href="/ajuda">Central de ajuda</Link></li>
            <li><Link className={a} href="/contato">Fale conosco</Link></li>
            <li><Link className={a} href="/conta/biblioteca">Meus downloads</Link></li>
            <li><Link className={a} href="/termos">Termos de uso</Link></li>
            <li><Link className={a} href="/privacidade">Política de privacidade</Link></li>
          </ul>
        </div>
        <div>
          <p className="mb-4 font-semibold">Empresa</p>
          <ul className={col}>
            <li><Link className={a} href="/sobre">Sobre nós</Link></li>
            <li><Link className={a} href="/contato?assunto=Quero%20vender">Venda seus modelos</Link></li>
            <li>contato@forja3d.com.br</li>
            <li>Seg. a sex., 9h às 18h</li>
          </ul>
        </div>
      </div>
      <div className="border-t border-line">
        <div className="container-x flex flex-col items-center justify-between gap-2 py-6 text-xs text-subtle sm:flex-row">
          <p>© {new Date().getFullYear()} Forja3D Comércio Digital Ltda. — CNPJ 00.000.000/0001-00 (fictício). Todos os direitos reservados.</p>
          <p>Pagamentos processados por Mercado Pago · PIX · Cartão de crédito</p>
        </div>
      </div>
    </footer>
  );
}
