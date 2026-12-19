import "server-only";
import { and, asc, desc, eq, isNull, lte, or, sql } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { getDb } from "@/src/db/client";
import {
  blogCategories,
  blogPosts,
  menuItems,
  menus,
  mediaAssets,
  pageBlocks,
  pages,
  postTags,
  blogTags,
  redirects,
  profiles,
} from "@/src/db/schema";

const coverMedia = alias(mediaAssets, "cover_media");

export type PageBlockRow = typeof pageBlocks.$inferSelect;
export type PageRow = typeof pages.$inferSelect;
export type MenuRow = typeof menus.$inferSelect;
export type MenuItemRow = typeof menuItems.$inferSelect;
export type BlogPostRow = typeof blogPosts.$inferSelect;
export type BlogCategoryRow = typeof blogCategories.$inferSelect;
export type RedirectRow = typeof redirects.$inferSelect;

function publishedCondition(now = new Date()) {
  return and(
    eq(blogPosts.status, "published"),
    isNull(blogPosts.deletedAt),
    or(isNull(blogPosts.publishAt), lte(blogPosts.publishAt, now)),
  );
}

export async function listActiveHomepageBlocks(): Promise<PageBlockRow[]> {
  return getDb()
    .select()
    .from(pageBlocks)
    .where(
      and(
        eq(pageBlocks.placement, "homepage"),
        eq(pageBlocks.isActive, true),
        isNull(pageBlocks.pageId),
      ),
    )
    .orderBy(asc(pageBlocks.sortOrder), asc(pageBlocks.createdAt));
}

export async function listAllHomepageBlocks(): Promise<PageBlockRow[]> {
  return getDb()
    .select()
    .from(pageBlocks)
    .where(and(eq(pageBlocks.placement, "homepage"), isNull(pageBlocks.pageId)))
    .orderBy(asc(pageBlocks.sortOrder), asc(pageBlocks.createdAt));
}

export async function getPageBlockById(id: string): Promise<PageBlockRow | null> {
  const [row] = await getDb().select().from(pageBlocks).where(eq(pageBlocks.id, id)).limit(1);
  return row ?? null;
}

export async function findPublishedPageBySlug(slug: string): Promise<PageRow | null> {
  const now = new Date();
  const [row] = await getDb()
    .select()
    .from(pages)
    .where(
      and(
        eq(pages.slug, slug),
        eq(pages.status, "published"),
        isNull(pages.deletedAt),
        or(isNull(pages.publishAt), lte(pages.publishAt, now)),
      ),
    )
    .limit(1);
  return row ?? null;
}

export async function findMenuByKey(key: string): Promise<MenuRow | null> {
  const [row] = await getDb().select().from(menus).where(eq(menus.key, key)).limit(1);
  return row ?? null;
}

export async function listMenuItems(menuId: string): Promise<MenuItemRow[]> {
  return getDb()
    .select()
    .from(menuItems)
    .where(eq(menuItems.menuId, menuId))
    .orderBy(asc(menuItems.sortOrder), asc(menuItems.createdAt));
}

export async function listActiveMenuItemsByKey(key: string): Promise<MenuItemRow[]> {
  return getDb()
    .select({
      id: menuItems.id,
      menuId: menuItems.menuId,
      label: menuItems.label,
      href: menuItems.href,
      sortOrder: menuItems.sortOrder,
      isActive: menuItems.isActive,
      createdAt: menuItems.createdAt,
      updatedAt: menuItems.updatedAt,
    })
    .from(menuItems)
    .innerJoin(menus, eq(menuItems.menuId, menus.id))
    .where(and(eq(menus.key, key), eq(menuItems.isActive, true)))
    .orderBy(asc(menuItems.sortOrder), asc(menuItems.createdAt));
}

export async function listAllMenus(): Promise<(MenuRow & { itemCount: number })[]> {
  const rows = await getDb()
    .select({
      id: menus.id,
      key: menus.key,
      name: menus.name,
      updatedAt: menus.updatedAt,
      itemCount: sql<number>`count(${menuItems.id})::int`,
    })
    .from(menus)
    .leftJoin(menuItems, eq(menuItems.menuId, menus.id))
    .groupBy(menus.id)
    .orderBy(asc(menus.key));
  return rows;
}

export async function listPublishedBlogPosts(input?: {
  categorySlug?: string | null;
  limit?: number;
}): Promise<
  {
    id: string;
    slug: string;
    title: string;
    excerpt: string | null;
    coverMediaKey: string | null;
    categoryName: string | null;
    categorySlug: string | null;
    publishAt: Date | null;
    createdAt: Date;
  }[]
> {
  const conditions = [publishedCondition()];
  if (input?.categorySlug) {
    conditions.push(eq(blogCategories.slug, input.categorySlug));
  }
  const query = getDb()
    .select({
      id: blogPosts.id,
      slug: blogPosts.slug,
      title: blogPosts.title,
      excerpt: blogPosts.excerpt,
      coverMediaKey: coverMedia.key,
      categoryName: blogCategories.name,
      categorySlug: blogCategories.slug,
      publishAt: blogPosts.publishAt,
      createdAt: blogPosts.createdAt,
    })
    .from(blogPosts)
    .leftJoin(blogCategories, eq(blogPosts.categoryId, blogCategories.id))
    .leftJoin(coverMedia, eq(blogPosts.coverMediaId, coverMedia.id))
    .where(and(...conditions))
    .orderBy(desc(sql`coalesce(${blogPosts.publishAt}, ${blogPosts.createdAt})`), desc(blogPosts.createdAt));
  return input?.limit ? query.limit(input.limit) : query;
}

export async function findPublishedBlogPostBySlug(slug: string) {
  const [row] = await getDb()
    .select({
      post: blogPosts,
      categoryName: blogCategories.name,
      categorySlug: blogCategories.slug,
      authorName: profiles.fullName,
      coverMediaKey: coverMedia.key,
    })
    .from(blogPosts)
    .leftJoin(blogCategories, eq(blogPosts.categoryId, blogCategories.id))
    .leftJoin(profiles, eq(blogPosts.authorId, profiles.id))
    .leftJoin(coverMedia, eq(blogPosts.coverMediaId, coverMedia.id))
    .where(and(eq(blogPosts.slug, slug), publishedCondition()))
    .limit(1);
  if (!row) return null;

  const tags = await getDb()
    .select({ id: blogTags.id, slug: blogTags.slug, name: blogTags.name })
    .from(postTags)
    .innerJoin(blogTags, eq(postTags.tagId, blogTags.id))
    .where(eq(postTags.postId, row.post.id));

  return { ...row, tags };
}

export async function listBlogCategories(): Promise<BlogCategoryRow[]> {
  return getDb()
    .select()
    .from(blogCategories)
    .orderBy(asc(blogCategories.sortOrder), asc(blogCategories.name));
}

export async function listRedirects(): Promise<RedirectRow[]> {
  return getDb().select().from(redirects).orderBy(asc(redirects.fromPath));
}

export async function listRedirectsMap(): Promise<
  Map<string, { toPath: string | null; status: "301" | "302" | "410" }>
> {
  const rows = await getDb().select().from(redirects);
  return new Map(rows.map((row) => [row.fromPath, { toPath: row.toPath, status: row.status }]));
}
