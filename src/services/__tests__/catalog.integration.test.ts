import { afterAll, describe, expect, it } from "vitest";
import {
  getBrandPage,
  getCategoryPage,
  getHomeData,
  getNavCategories,
  getNavMenu,
  getProductPage,
  getProductsPage,
  listBrandProducts,
  listCategoryProducts,
  searchProducts,
  suggestSearch,
} from "@/src/services/catalog";
import { getSitemapData } from "@/src/services/seo";
import { closeDb } from "@/src/db/client";
import { parseProductFilters, toSerializedFilters } from "@/src/lib/product-filters";

const hasDatabase = Boolean(process.env.DATABASE_URL);
const describeWithDb = hasDatabase ? describe : describe.skip;

const KCOOLER_SLUG = "کولر-آبی-8000-کوپال-مدل-kc80";

afterAll(async () => {
  await closeDb();
});

describeWithDb("catalog service (product.sql database)", () => {
  it("exposes root categories for navigation", async () => {
    const categories = await getNavCategories();
    const slugs = categories.map((c) => c.slug);
    expect(slugs).toContain("water-heater");
    expect(slugs).toContain("سرمایشی");
    expect(slugs).not.toContain("brands");
    expect(categories).toHaveLength(11);
  });

  it("builds the navigation mega menu with subcategories and brands", async () => {
    const menu = await getNavMenu();
    expect(menu).toHaveLength(11);

    const cooling = menu.find((c) => c.slug === "سرمایشی")!;
    expect(cooling.subcategories.map((s) => s.slug)).toEqual([
      "split",
      "water-cooler",
    ]);
    const waterCooler = cooling.subcategories.find((s) => s.slug === "water-cooler")!;
    expect(waterCooler.brands.map((b) => b.slug)).toContain("copal");
    expect(cooling.brands.map((b) => b.slug)).toContain("copal");
  });

  it("includes every published category in the navigation menu tree", async () => {
    const menu = await getNavMenu();
    const flatten = (nodes: (typeof menu)[number]["subcategories"]): string[] =>
      nodes.flatMap((node) => [node.slug, ...flatten(node.children)]);
    const slugs = menu.flatMap((category) => [
      category.slug,
      ...flatten(category.subcategories),
    ]);

    expect(slugs).toHaveLength(62);
    expect(new Set(slugs).size).toBe(62);
    expect(slugs).toContain("q4");
    expect(slugs).toContain("کولر-کوپال");

    const pages = await Promise.all(slugs.map((slug) => getCategoryPage(slug)));
    expect(pages.every((page) => page !== null)).toBe(true);
  });

  it("lists products from subcategories on the root category page", async () => {
    const cooling = await getCategoryPage("سرمایشی");
    expect(cooling!.children.map((c) => c.slug)).toEqual([
      "split",
      "water-cooler",
    ]);

    const filters = { page: 1, sort: "newest" as const, brandIds: [], attributeSelections: [] };
    const rootResult = await listCategoryProducts({ categorySlug: "سرمایشی", filters });
    expect(rootResult.total).toBe(174);

    const subResult = await listCategoryProducts({ categorySlug: "water-cooler", filters });
    expect(subResult.total).toBe(51);
  });

  it("includes the category ancestor chain in product breadcrumbs", async () => {
    const product = await getProductPage(KCOOLER_SLUG);
    expect(product).not.toBeNull();
    expect(product!.breadcrumbs.map((b) => b.href)).toEqual([
      "/",
      "/categories/سرمایشی",
      "/categories/water-cooler",
      "/categories/کولر-کوپال",
      `/products/${KCOOLER_SLUG}`,
    ]);
  });

  it("returns homepage data from the database", async () => {
    const home = await getHomeData();
    expect(home.categories.length).toBeGreaterThan(0);
    expect(home.newest.length).toBeGreaterThan(0);
    expect(Array.isArray(home.offers)).toBe(true);
    expect(
      home.offers.every(
        (p) => p.compareAtRial !== null && p.priceRial !== null && p.compareAtRial > p.priceRial,
      ),
    ).toBe(true);
  });

  it("lists products sorted by price", async () => {
    const page = await getProductsPage({ sort: "price_asc", page: 1 });
    expect(page.total).toBe(388);
    const prices = page.products.map((p) => p.priceRial ?? 0);
    const sorted = [...prices].sort((a, b) => a - b);
    expect(prices).toEqual(sorted);
  });

  it("returns a product page with variants, images, related products and brand", async () => {
    const product = await getProductPage(KCOOLER_SLUG);
    expect(product).not.toBeNull();
    expect(product!.name).toContain("کوپال");
    expect(product!.brand?.slug).toBe("copal");
    expect(product!.variants).toHaveLength(1);
    expect(product!.variants[0].priceRial).toBe(170_000_000);
    expect(product!.variants[0].stock).toBe("in_stock");
    expect(product!.images.length).toBeGreaterThan(0);
    expect(product!.related.length).toBeGreaterThan(0);
    expect(product!.breadcrumbs[0].href).toBe("/");
  });

  it("returns stock statuses for in-stock, out-of-stock and call-for-price products", async () => {
    const outOfStock = await getProductPage("رادیاتور-ایستاده-آنیت،-مدل-اپتیما-جدی");
    expect(outOfStock!.variants[0].stock).toBe("out_of_stock");

    const callForPrice = await getProductPage("محلول-صداگیر-mc2");
    expect(callForPrice!.variants).toHaveLength(0);
    expect(callForPrice!.longDescription).toBeTruthy();

    const search = await searchProducts("محلول صداگیر");
    const card = search.products.find((p) => p.slug === "محلول-صداگیر-mc2");
    expect(card?.stock).toBe("in_stock");
  });

  it("returns null for unknown slugs", async () => {
    expect(await getProductPage("does-not-exist")).toBeNull();
    expect(await getCategoryPage("does-not-exist")).toBeNull();
    expect(await getBrandPage("does-not-exist")).toBeNull();
  });

  it("builds category page data with brand filters", async () => {
    const category = await getCategoryPage("سرمایشی");
    expect(category).not.toBeNull();
    expect(category!.filterConfig.attributes).toHaveLength(0);
    expect(category!.filterConfig.brands.map((b) => b.slug)).toContain("copal");
  });

  it("filters category products by brand", async () => {
    const category = await getCategoryPage("سرمایشی");
    const parsed = parseProductFilters({ brand: "copal" }, category!.filterConfig);
    expect(parsed.brandIds).toHaveLength(1);

    const result = await listCategoryProducts({
      categorySlug: "سرمایشی",
      filters: parsed,
    });
    expect(result.total).toBeGreaterThan(0);
    expect(result.products.every((p) => p.brandSlug === "copal")).toBe(true);

    const serialized = toSerializedFilters(parsed, category!.filterConfig);
    expect(serialized.brands).toEqual(["copal"]);
  });

  it("ignores unknown filter options and brands", async () => {
    const category = await getCategoryPage("سرمایشی");
    const parsed = parseProductFilters(
      { "attr.energy_class": "Z++", brand: "unknown-brand" },
      category!.filterConfig,
    );
    expect(parsed.attributeSelections).toHaveLength(0);
    expect(parsed.brandIds).toHaveLength(0);
  });

  it("searches with Persian normalization (Arabic letters, ZWNJ)", async () => {
    const result = await searchProducts("كولر\u200cآبي 8000 كوپال");
    expect(result.total).toBeGreaterThan(0);
    expect(result.products.some((p) => p.slug === KCOOLER_SLUG)).toBe(true);

    const broad = await searchProducts("كولر\u200cآبي");
    expect(broad.total).toBeGreaterThan(0);
    expect(broad.categories.some((c) => c.slug === "water-cooler")).toBe(true);
  });

  it("returns no results for an unmatched query", async () => {
    const result = await searchProducts("زززززز");
    expect(result.total).toBe(0);
    expect(result.products).toHaveLength(0);
  });

  it("suggests products and categories for autocomplete", async () => {
    const suggestion = await suggestSearch("کولر");
    expect(suggestion.categories.some((c) => c.slug === "water-cooler")).toBe(true);
    expect(suggestion.products.length).toBeGreaterThan(0);
  });

  it("builds brand pages with products", async () => {
    const brand = await getBrandPage("copal");
    expect(brand).not.toBeNull();
    expect(brand!.name).toBe("کوپال");
    expect(brand!.breadcrumbs.map((b) => b.href)).toEqual(["/", "/brands/copal"]);
    expect(brand!.filterConfig.brands).toEqual([]);

    const filters = { page: 1, sort: "newest" as const, brandIds: [], attributeSelections: [] };
    const result = await listBrandProducts({ brandSlug: "copal", filters });
    expect(result.total).toBe(41);
    expect(result.products.every((p) => p.brandSlug === "copal")).toBe(true);
  });

  it("provides sitemap entries", async () => {
    const sitemap = await getSitemapData();
    expect(sitemap.categories).toHaveLength(62);
    expect(sitemap.brands).toHaveLength(9);
    expect(sitemap.products).toHaveLength(388);
  });
});
