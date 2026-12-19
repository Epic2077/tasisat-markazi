import "server-only";
import { and, asc, eq, isNull, lte, or } from "drizzle-orm";
import { getDb } from "@/src/db/client";
import { blogPosts, brands, categories, pages, products, seoMeta } from "@/src/db/schema";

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

/** Brands that have at least one published product. */
export async function listSitemapPages(): Promise<
  { slug: string; updatedAt: Date }[]
> {
  const now = new Date();
  return getDb()
    .select({ slug: pages.slug, updatedAt: pages.updatedAt })
    .from(pages)
    .where(
      and(
        eq(pages.status, "published"),
        isNull(pages.deletedAt),
        or(isNull(pages.publishAt), lte(pages.publishAt, now)),
      ),
    )
    .orderBy(asc(pages.slug));
}

export async function listSitemapPosts(): Promise<
  { slug: string; updatedAt: Date }[]
> {
  const now = new Date();
  return getDb()
    .select({ slug: blogPosts.slug, updatedAt: blogPosts.updatedAt })
    .from(blogPosts)
    .where(
      and(
        eq(blogPosts.status, "published"),
        isNull(blogPosts.deletedAt),
        or(isNull(blogPosts.publishAt), lte(blogPosts.publishAt, now)),
      ),
    )
    .orderBy(asc(blogPosts.slug));
}

export async function listSitemapBrands(): Promise<
  { slug: string; updatedAt: Date }[]
> {
  const now = new Date();
  return getDb()
    .selectDistinct({ slug: brands.slug, updatedAt: brands.updatedAt })
    .from(brands)
    .innerJoin(products, eq(products.brandId, brands.id))
    .where(
      and(
        isNull(brands.deletedAt),
        eq(products.status, "published"),
        isNull(products.deletedAt),
        or(isNull(products.publishAt), lte(products.publishAt, now)),
      ),
    )
    .orderBy(asc(brands.slug));
}
