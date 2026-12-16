import type { MetadataRoute } from "next";
import { absoluteUrl } from "@/src/lib/site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        // Search results and API endpoints are never useful to index.
        disallow: ["/search", "/api/"],
      },
    ],
    sitemap: absoluteUrl("/sitemap.xml"),
  };
}
