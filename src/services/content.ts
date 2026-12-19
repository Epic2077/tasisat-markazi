import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import * as contentRepo from "@/src/repositories/content";
import { findSeoMeta, type SeoMetaRow } from "@/src/repositories/seo";

export type HomepageBlock = {
  id: string;
  type: string;
  title: string | null;
  props: Record<string, unknown>;
  sortOrder: number;
};

const DEFAULT_HOMEPAGE_BLOCKS: HomepageBlock[] = [
  { id: "default-hero", type: "hero", title: null, props: {}, sortOrder: 0 },
  {
    id: "default-categories",
    type: "categories",
    title: null,
    props: { limit: 6 },
    sortOrder: 1,
  },
  {
    id: "default-promo-1",
    type: "promo",
    title: "گرمای مطبوع در خانه",
    props: {
      src: "/images/smallbanner2.png",
      title: "گرمای مطبوع در خانه",
      description: "انواع بخاری های برقی و گازی",
      buttonText: "مشاهده همه",
      href: "/categories/بخاری",
      direction: "right",
    },
    sortOrder: 2,
  },
  {
    id: "default-promo-2",
    type: "promo",
    title: "تابستان را خنک بمانید.",
    props: {
      src: "/images/smallbanner1.png",
      title: "تابستان را خنک بمانید.",
      description: "انواع کولر های آبی با تخفیف ویژه",
      buttonText: "مشاهده همه",
      href: "/categories/water-cooler",
      direction: "left",
    },
    sortOrder: 3,
  },
  {
    id: "default-offers",
    type: "product_section",
    title: "پیشنهادهای ویژه",
    props: { source: "offers" },
    sortOrder: 4,
  },
  {
    id: "default-newest",
    type: "product_section",
    title: "جدیدترین محصولات",
    props: { source: "newest", href: "/products" },
    sortOrder: 5,
  },
  {
    id: "default-trust",
    type: "trust",
    title: null,
    props: { source: "trust" },
    sortOrder: 6,
  },
];

export async function getHomepageBlocks(): Promise<HomepageBlock[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag("content:homepage");

  const rows = await contentRepo.listActiveHomepageBlocks().catch(() => []);
  if (rows.length === 0) return DEFAULT_HOMEPAGE_BLOCKS;
  return rows.map((row) => ({
    id: row.id,
    type: row.type,
    title: row.title,
    props: row.props,
    sortOrder: row.sortOrder,
  }));
}

export type MenuLink = { id: string; label: string; href: string };

const DEFAULT_HEADER_LINKS: MenuLink[] = [
  { id: "default-home", label: "صفحه اصلی", href: "/" },
  { id: "default-categories", label: "محصولات", href: "#categories" },
  { id: "default-offers", label: "پیشنهاد ویژه", href: "/offers" },
  { id: "default-blog", label: "مجله و راهنما", href: "/blog" },
  { id: "default-about", label: "درباره ما", href: "/about" },
  { id: "default-contact", label: "تماس با ما", href: "/contact" },
];

const DEFAULT_FOOTER_LINKS: MenuLink[] = [
  { id: "default-footer-home", label: "صفحه اصلی", href: "/" },
  { id: "default-footer-products", label: "همه محصولات", href: "/products" },
  { id: "default-footer-offers", label: "پیشنهاد ویژه", href: "/offers" },
  { id: "default-footer-blog", label: "مجله و راهنما", href: "/blog" },
  { id: "default-footer-about", label: "درباره ما", href: "/about" },
  { id: "default-footer-contact", label: "تماس با ما", href: "/contact" },
];

async function loadMenuLinks(
  key: string,
  fallback: MenuLink[],
): Promise<MenuLink[]> {
  const rows = await contentRepo.listActiveMenuItemsByKey(key).catch(() => []);
  if (rows.length === 0) return fallback;
  return rows.map((row) => ({ id: row.id, label: row.label, href: row.href }));
}

export async function getHeaderMenuLinks(): Promise<MenuLink[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("content:menus");
  return loadMenuLinks("header", DEFAULT_HEADER_LINKS);
}

export async function getFooterMenuLinks(): Promise<MenuLink[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("content:menus");
  return loadMenuLinks("footer", DEFAULT_FOOTER_LINKS);
}

export type PublicPageData = {
  id: string;
  slug: string;
  title: string;
  body: string | null;
  type: string;
  updatedAt: Date;
  seo: SeoMetaRow | null;
};

export async function getPublishedPageBySlug(
  slug: string,
): Promise<PublicPageData | null> {
  "use cache";
  cacheLife("hours");
  cacheTag("content:pages", `content:page:${slug}`);

  const page = await contentRepo
    .findPublishedPageBySlug(slug)
    .catch(() => null);
  if (!page) return null;
  const seo = await findSeoMeta("page", page.id);
  return {
    id: page.id,
    slug: page.slug,
    title: page.title,
    body: page.body,
    type: page.type,
    updatedAt: page.updatedAt,
    seo,
  };
}

export async function getBlogIndexData(categorySlug?: string | null) {
  "use cache";
  cacheLife("minutes");
  cacheTag("content:blog");

  const [posts, categories] = await Promise.all([
    contentRepo
      .listPublishedBlogPosts({ categorySlug: categorySlug || null, limit: 48 })
      .catch(() => []),
    contentRepo.listBlogCategories().catch(() => []),
  ]);
  return { posts, categories };
}

export async function getPublishedBlogPost(slug: string) {
  "use cache";
  cacheLife("hours");
  cacheTag("content:blog", `content:post:${slug}`);

  const post = await contentRepo
    .findPublishedBlogPostBySlug(slug)
    .catch(() => null);
  if (!post) return null;
  const seo = await findSeoMeta("post", post.post.id);
  return { ...post, seo };
}
