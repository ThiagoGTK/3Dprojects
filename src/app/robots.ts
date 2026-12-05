import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/utils";

/** /robots.txt — bloqueia áreas privadas para buscadores. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/admin", "/conta", "/api", "/carrinho", "/checkout", "/entrar", "/cadastro"] }],
    sitemap: `${siteUrl()}/sitemap.xml`,
  };
}
