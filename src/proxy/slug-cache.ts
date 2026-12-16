import { and, eq, isNull, lte, or } from "drizzle-orm";
import { getDb } from "@/src/db/client";
import { categories, products } from "@/src/db/schema";

const TTL_MS = 30_000;

type SlugCache = {
  expiresAt: number;
  productSlugs: Set<string>;
  categorySlugs: Set<string>;
};

const globalForSlugs = globalThis as unknown as { __slugCache?: SlugCache };

async function loadSlugs(): Promise<SlugCache> {
  const now = new Date();
  const db = getDb();
  const [productRows, categoryRows] = await Promise.all([
    db
      .select({ slug: products.slug })
      .from(products)
      .where(
        and(
          eq(products.status, "published"),
          isNull(products.deletedAt),
          or(isNull(products.publishAt), lte(products.publishAt, now)),
        ),
      ),
    db
      .select({ slug: categories.slug })
      .from(categories)
      .where(and(eq(categories.status, "published"), isNull(categories.deletedAt))),
  ]);

  return {
    expiresAt: Date.now() + TTL_MS,
    productSlugs: new Set(productRows.map((row) => row.slug)),
    categorySlugs: new Set(categoryRows.map((row) => row.slug)),
  };
}

async function getSlugCache(): Promise<SlugCache | null> {
  const cached = globalForSlugs.__slugCache;
  if (cached && cached.expiresAt > Date.now()) return cached;
  try {
    const fresh = await loadSlugs();
    globalForSlugs.__slugCache = fresh;
    return fresh;
  } catch (error) {
    console.error("Proxy slug cache unavailable; failing open", error);
    return null;
  }
}

/**
 * Proxy runs before streaming starts, so it is the only place a missing slug
 * can produce a real HTTP 404 (streamed `notFound()` keeps its 200 status).
 * On DB errors we fail open and let the page render.
 */
export async function isKnownProductSlug(slug: string): Promise<boolean> {
  const cache = await getSlugCache();
  return cache ? cache.productSlugs.has(slug) : true;
}

export async function isKnownCategorySlug(slug: string): Promise<boolean> {
  const cache = await getSlugCache();
  return cache ? cache.categorySlugs.has(slug) : true;
}
