import "server-only";
import { and, asc, eq, isNull, lte, or } from "drizzle-orm";
import { getDb } from "@/src/db/client";
import { categories, products, seoMeta } from "@/src/db/schema";

export type SeoEntityType = "product" | "category" | "brand" | "page" | "post";

export type SeoMetaRow = {
  title: string | null;
  description: string | null;
  canonical: string | null;
  robots: string;
  ogTitle: string | null;
  ogDescription: string | null;
  ogImageId: string | null;
  twitterTitle: string | null;
  twitterDescription: string | null;
};

export async function findSeoMeta(
  entityType: SeoEntityType,
  entityId: string,
): Promise<SeoMetaRow | null> {
  const [row] = await getDb()
    .select({
      title: seoMeta.title,
      description: seoMeta.description,
      canonical: seoMeta.canonical,
      robots: seoMeta.robots,
      ogTitle: seoMeta.ogTitle,
      ogDescription: seoMeta.ogDescription,
      ogImageId: seoMeta.ogImageId,
      twitterTitle: seoMeta.twitterTitle,
      twitterDescription: seoMeta.twitterDescription,
    })
    .from(seoMeta)
    .where(and(eq(seoMeta.entityType, entityType), eq(seoMeta.entityId, entityId)))
    .limit(1);
  return row ?? null;
}

export async function listSitemapProducts(): Promise<
  { slug: string; updatedAt: Date }[]
> {
  const now = new Date();
  return getDb()
    .select({ slug: products.slug, updatedAt: products.updatedAt })
    .from(products)
    .where(
      and(
        eq(products.status, "published"),
        isNull(products.deletedAt),
        or(isNull(products.publishAt), lte(products.publishAt, now)),
      ),
    )
    .orderBy(asc(products.slug));
}

export async function listSitemapCategories(): Promise<
  { slug: string; updatedAt: Date }[]
> {
  return getDb()
    .select({ slug: categories.slug, updatedAt: categories.updatedAt })
    .from(categories)
    .where(and(eq(categories.status, "published"), isNull(categories.deletedAt)))
    .orderBy(asc(categories.slug));
}
