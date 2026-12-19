import { NextResponse, type NextRequest } from "next/server";
import {
  findRedirectForPath,
  isKnownCategorySlug,
  isKnownProductSlug,
} from "@/src/proxy/slug-cache";

// Returns a real 404 status for unknown product/category slugs before any
// streaming starts (a streamed notFound() would keep the 200 status).
export async function proxy(request: NextRequest) {
  let decodedPathname = request.nextUrl.pathname;
  try {
    decodedPathname = decodeURIComponent(decodedPathname);
  } catch {
    // Keep raw path when percent-encoding is invalid.
  }

  const redirect = await findRedirectForPath(decodedPathname);
  if (redirect) {
    if (redirect.status === "410") {
      return new NextResponse("این صفحه حذف شده است.", {
        status: 410,
        headers: { "content-type": "text/plain; charset=utf-8" },
      });
    }
    if (redirect.toPath) {
      return NextResponse.redirect(new URL(redirect.toPath, request.url), Number(redirect.status));
    }
  }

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
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|api|admin|images|uploads|robots.txt|sitemap.xml).*)",
  ],
};
