import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import {
  listSitemapCategories,
  listSitemapProducts,
} from "@/src/repositories/seo";

export const STATIC_SITEMAP_PAGES: {
  path: string;
  changeFrequency: "daily" | "weekly" | "monthly";
  priority: number;
}[] = [
  { path: "/", changeFrequency: "daily", priority: 1 },
  { path: "/products", changeFrequency: "daily", priority: 0.9 },
  { path: "/offers", changeFrequency: "weekly", priority: 0.8 },
  { path: "/blog", changeFrequency: "weekly", priority: 0.7 },
  { path: "/about", changeFrequency: "monthly", priority: 0.5 },
  { path: "/contact", changeFrequency: "monthly", priority: 0.5 },
];

export type SitemapData = {
  staticPages: typeof STATIC_SITEMAP_PAGES;
  categories: { slug: string; updatedAt: Date }[];
  products: { slug: string; updatedAt: Date }[];
};

export async function getSitemapData(): Promise<SitemapData> {
  "use cache";
  cacheLife("max");
  cacheTag("catalog:categories", "catalog:products", "seo:sitemap");

  const [categories, products] = await Promise.all([
    listSitemapCategories(),
    listSitemapProducts(),
  ]);

  return { staticPages: STATIC_SITEMAP_PAGES, categories, products };
}
