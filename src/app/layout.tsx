import type { Metadata, Viewport } from "next";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import "./globals.css";
import { Providers } from "@/components/providers";
import { Header } from "@/components/layout/header";
import { Footer } from "@/components/layout/footer";
import { siteName, siteUrl } from "@/lib/utils";

/** Metadados padrão de SEO (cada página pode sobrescrever). */
export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: { default: `${siteName()} — Modelos 3D para imprimir`, template: `%s | ${siteName()}` },
  description: "Marketplace de arquivos STL, 3MF e OBJ para impressão 3D. Compre, baixe e imprima modelos testados de criadores brasileiros.",
  keywords: ["stl", "impressão 3d", "modelos 3d", "3mf", "arquivos para imprimir", "marketplace 3d"],
  openGraph: { type: "website", locale: "pt_BR", siteName: siteName() },
  icons: { icon: "/icon.svg" },
};

export const viewport: Viewport = { themeColor: "#07070d" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" className={`${GeistSans.variable} ${GeistMono.variable}`}>
      <body className="min-h-screen">
        <Providers>
          <div className="flex min-h-screen flex-col">
            <Header />
            <main className="flex-1">{children}</main>
            <Footer />
          </div>
        </Providers>
      </body>
    </html>
  );
}
