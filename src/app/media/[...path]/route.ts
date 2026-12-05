/** GET /media/... — serve imagens PÚBLICAS enviadas pelo admin (driver de storage local). */
import { readLocalPublic } from "@/lib/storage";

const TYPES: Record<string, string> = { webp: "image/webp", png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", gif: "image/gif", avif: "image/avif", stl: "model/stl" };

export async function GET(_: Request, { params }: { params: Promise<{ path: string[] }> }) {
  const { path } = await params;
  const key = path.join("/");
  const ext = key.split(".").pop()?.toLowerCase() ?? "";
  if (!TYPES[ext]) return new Response("Não encontrado", { status: 404 });
  try {
    const data = await readLocalPublic(key);
    return new Response(new Uint8Array(data), { headers: { "Content-Type": TYPES[ext], "Cache-Control": "public, max-age=31536000, immutable" } });
  } catch {
    return new Response("Não encontrado", { status: 404 });
  }
}
