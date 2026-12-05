import type { NextConfig } from "next";

/**
 * Configuração do Next.js.
 * - serverExternalPackages: bibliotecas Node que não devem ser empacotadas pelo bundler.
 * - images.remotePatterns: libera imagens vindas do storage S3/Supabase (se configurado).
 */
const s3Public = process.env.S3_PUBLIC_URL ? new URL(process.env.S3_PUBLIC_URL) : null;

const nextConfig: NextConfig = {
  serverExternalPackages: ["postgres", "bcryptjs", "nodemailer"],
  images: {
    remotePatterns: s3Public
      ? [{ protocol: s3Public.protocol.replace(":", "") as "http" | "https", hostname: s3Public.hostname }]
      : [],
  },
  experimental: {
    // Server Actions são usadas em formulários; uploads grandes vão pela rota /api/admin/upload
    serverActions: { bodySizeLimit: "8mb" },
  },
  // Cabeçalhos de segurança básicos em todas as respostas
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        ],
      },
    ];
  },
};

export default nextConfig;
