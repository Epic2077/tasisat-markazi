import type { NextRequest } from "next/server";
import { suggestSearch } from "@/src/services/catalog";

export async function GET(request: NextRequest) {
  const q = request.nextUrl.searchParams.get("q") ?? "";
  if (q.trim().length < 2) {
    return Response.json({ products: [], categories: [] });
  }

  const suggestion = await suggestSearch(q);
  return Response.json(suggestion, {
    headers: {
      "Cache-Control": "public, max-age=60, stale-while-revalidate=300",
    },
  });
}
