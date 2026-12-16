import { NextResponse, type NextRequest } from "next/server";
import {
  isKnownCategorySlug,
  isKnownProductSlug,
} from "@/src/proxy/slug-cache";

// Returns a real 404 status for unknown product/category slugs before any
// streaming starts (a streamed notFound() would keep the 200 status).
export async function proxy(request: NextRequest) {
  const segments = request.nextUrl.pathname.split("/").filter(Boolean);
  if (segments.length !== 2) return NextResponse.next();

  const [kind, rawSlug] = segments;
  let slug = rawSlug;
  try {
    slug = decodeURIComponent(rawSlug);
  } catch {
    // Keep the raw segment if it is not valid percent-encoding.
  }

  let exists: boolean;
  if (kind === "products") {
    exists = await isKnownProductSlug(slug);
  } else if (kind === "categories") {
    exists = await isKnownCategorySlug(slug);
  } else {
    return NextResponse.next();
  }

  if (exists) return NextResponse.next();

  const url = request.nextUrl.clone();
  url.pathname = "/_not-found";
  url.search = "";
  return NextResponse.rewrite(url);
}

export const config = {
  matcher: ["/products/:slug", "/categories/:slug"],
};
