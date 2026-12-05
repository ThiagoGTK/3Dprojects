import type { NextConfig } from "next";

/**
 * Configuração da VITRINE ESTÁTICA (GitHub Pages).
 * - output "export": gera só HTML/CSS/JS em vitrine/out (sem servidor Node).
 * - basePath: o GitHub Pages publica o site em https://<usuario>.github.io/<repositorio>,
 *   então todas as rotas precisam do prefixo "/<repositorio>" (padrão: /3Dprojects).
 * - trailingSlash: gera /modelos/index.html, formato que o GitHub Pages entende.
 * - images.unoptimized: não há servidor para redimensionar imagens.
 * - externalDir: permite compilar os componentes da loja que ficam fora desta pasta (../src).
 */
const basePath = process.env.VITRINE_BASE_PATH ?? "/3Dprojects";

const nextConfig: NextConfig = {
  output: "export",
  basePath: basePath || undefined,
  trailingSlash: true,
  images: { unoptimized: true },
  env: { NEXT_PUBLIC_BASE_PATH: basePath, NEXT_PUBLIC_DEMO: "1" },
  experimental: { externalDir: true },
};

export default nextConfig;
