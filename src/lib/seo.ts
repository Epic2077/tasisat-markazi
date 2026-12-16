import type { Metadata } from "next";
import type { SeoMetaRow } from "@/src/repositories/seo";
import { absoluteUrl, siteConfig } from "@/src/lib/site";

export type BuildMetadataInput = {
  title: string;
  description: string;
  path: string;
  seo?: SeoMetaRow | null;
  image?: { url: string; alt: string };
  /** Overrides the robots directive (e.g. noindex for filtered category URLs). */
  robots?: string;
  type?: "website" | "article";
};

/**
 * Builds Next.js metadata from page defaults with optional admin overrides
 * from the seo_meta table. Defaults never become impossible to customize.
 */
export function buildMetadata(input: BuildMetadataInput): Metadata {
  const title = input.seo?.title?.trim() || input.title;
  const description = input.seo?.description?.trim() || input.description;
  const canonical = input.seo?.canonical?.trim() || input.path;
  const robots = input.robots ?? input.seo?.robots ?? "index, follow";
  const ogTitle = input.seo?.ogTitle?.trim() || title;
  const ogDescription = input.seo?.ogDescription?.trim() || description;
  const twitterTitle = input.seo?.twitterTitle?.trim() || ogTitle;
  const twitterDescription = input.seo?.twitterDescription?.trim() || ogDescription;

  const images = input.image
    ? [{ url: absoluteUrl(input.image.url), alt: input.image.alt }]
    : [{ url: absoluteUrl(siteConfig.ogImagePath), alt: siteConfig.name }];

  return {
    // Absolute title: callers pass the full title; the layout template would
    // otherwise append the site name a second time.
    title: { absolute: title },
    description,
    alternates: { canonical },
    robots,
    openGraph: {
      title: ogTitle,
      description: ogDescription,
      url: absoluteUrl(canonical),
      siteName: siteConfig.name,
      locale: siteConfig.locale,
      type: input.type ?? "website",
      images,
    },
    twitter: {
      card: "summary_large_image",
      title: twitterTitle,
      description: twitterDescription,
      images: images.map((img) => img.url),
    },
  };
}
