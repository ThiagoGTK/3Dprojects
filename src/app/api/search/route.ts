/** GET /api/search?q=termo — sugestões para o autocompletar da busca. */
import { NextResponse } from "next/server";
import { searchSuggestions } from "@/lib/queries";

export async function GET(req: Request) {
  const q = new URL(req.url).searchParams.get("q") ?? "";
  const items = await searchSuggestions(q.slice(0, 80));
  return NextResponse.json(items.map(({ id, slug, title, priceCents, image, categoryName }) => ({ id, slug, title, priceCents, image, categoryName })));
}
