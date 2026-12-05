/**
 * Layout raiz da VITRINE. Mesmo visual da loja (fontes, tema, cabeçalho e rodapé),
 * com uma faixa avisando que é uma demonstração.
 */
import type { Metadata, Viewport } from "next";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import "./globals.css";
import { Providers } from "@/components/providers";
import { Footer } from "@/components/layout/footer";
import { Header } from "@vitrine/components/header";
import { DemoBanner } from "@vitrine/components/demo-banner";
import { BASE_PATH } from "@vitrine/lib/data";

export const metadata: Metadata = {
  title: { default: "Forja3D — Modelos 3D para imprimir (vitrine)", template: "%s | Forja3D" },
  description: "Vitrine de demonstração da Forja3D, marketplace de arquivos STL, 3MF e OBJ para impressão 3D.",
  openGraph: { type: "website", locale: "pt_BR", siteName: "Forja3D" },
  icons: { icon: `${BASE_PATH}/icon.svg` }, // metadados não recebem o basePath sozinhos
};

export const viewport: Viewport = { themeColor: "#07070d" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" className={`${GeistSans.variable} ${GeistMono.variable}`}>
      <body className="min-h-screen">
        <Providers>
          <div className="flex min-h-screen flex-col">
            <DemoBanner />
            <Header />
            <main className="flex-1">{children}</main>
            <Footer />
          </div>
        </Providers>
      </body>
    </html>
  );
}
