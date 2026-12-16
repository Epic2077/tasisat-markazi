import { afterAll, describe, expect, it } from "vitest";
import {
  getCategoryPage,
  getHomeData,
  getNavCategories,
  getNavMenu,
  getProductPage,
  getProductsPage,
  listCategoryProducts,
  searchProducts,
  suggestSearch,
} from "@/src/services/catalog";
import { getSitemapData } from "@/src/services/seo";
import { closeDb } from "@/src/db/client";
import { parseProductFilters, toSerializedFilters } from "@/src/lib/product-filters";

const hasDatabase = Boolean(process.env.DATABASE_URL);
const describeWithDb = hasDatabase ? describe : describe.skip;

afterAll(async () => {
  await closeDb();
});

describeWithDb("catalog service (seeded database)", () => {
  it("exposes root categories for navigation", async () => {
    const categories = await getNavCategories();
    expect(categories.map((c) => c.slug)).toContain("heaters");
    expect(categories.map((c) => c.slug)).toContain("air-coolers");
    expect(categories).toHaveLength(6);
  });

  it("builds the navigation mega menu with subcategories, descriptions and brands", async () => {
    const menu = await getNavMenu();
    expect(menu).toHaveLength(6);

    const heaters = menu.find((c) => c.slug === "heaters")!;
    expect(heaters.description).toBeTruthy();
    expect(heaters.subcategories.map((s) => s.slug)).toEqual([
      "gas-heaters",
      "electric-heaters",
    ]);
    const electric = heaters.subcategories.find((s) => s.slug === "electric-heaters")!;
    expect(electric.description).toBeTruthy();
    expect(electric.brands.map((b) => b.slug)).toEqual(["akhwan", "snowa"]);
    // Root brands are the union of its subcategory brands (sorted by Persian name).
    expect(heaters.brands.map((b) => b.slug)).toEqual(["akhwan", "snowa", "botan"]);

    // Boilers have no subcategory: brands still appear directly under the root.
    const boilers = menu.find((c) => c.slug === "boilers")!;
    expect(boilers.subcategories).toHaveLength(0);
    expect(boilers.brands.map((b) => b.slug)).toEqual(["iran-radiator", "botan"]);
  });

  it("lists products from subcategories on the root category page", async () => {
    const airCoolers = await getCategoryPage("air-coolers");
    expect(airCoolers!.children.map((c) => c.slug)).toEqual([
      "cellulose-coolers",
      "low-power-coolers",
    ]);

    const filters = { page: 1, sort: "newest" as const, brandIds: [], attributeSelections: [] };
    const rootResult = await listCategoryProducts({ categorySlug: "air-coolers", filters });
    expect(rootResult.total).toBe(3);

    const subResult = await listCategoryProducts({ categorySlug: "low-power-coolers", filters });
    expect(subResult.total).toBe(1);
    expect(subResult.products[0].slug).toBe("parskhazar-air-cooler-3000");
  });

  it("includes the category ancestor chain in product breadcrumbs", async () => {
    const product = await getProductPage("snowa-air-cooler-5000");
    expect(product!.breadcrumbs.map((b) => b.href)).toEqual([
      "/",
      "/categories/air-coolers",
      "/categories/cellulose-coolers",
      "/products/snowa-air-cooler-5000",
    ]);
  });

  it("returns homepage data from the database", async () => {
    const home = await getHomeData();
    expect(home.categories.length).toBeGreaterThan(0);
    expect(home.categories.every((c) => Boolean(c.imageKey))).toBe(true);
    expect(home.newest.length).toBeGreaterThan(0);
    expect(home.offers.length).toBeGreaterThan(0);
    // Offers must actually be discounted.
    expect(
      home.offers.every((p) => p.compareAtRial !== null && p.priceRial !== null && p.compareAtRial > p.priceRial),
    ).toBe(true);
  });

  it("lists products sorted by price", async () => {
    const page = await getProductsPage({ sort: "price_asc", page: 1 });
    expect(page.total).toBe(15);
    const prices = page.products.map((p) => p.priceRial ?? 0);
    const sorted = [...prices].sort((a, b) => a - b);
    expect(prices).toEqual(sorted);
  });

  it("returns a product page with variants, specs, images, related products and SEO override", async () => {
    const product = await getProductPage("snowa-air-cooler-5000");
    expect(product).not.toBeNull();
    expect(product!.name).toContain("اسنوا");
    expect(product!.brand?.slug).toBe("snowa");
    expect(product!.variants.length).toBeGreaterThan(0);
    expect(product!.specs.some((s) => s.name === "شدت جریان هوا" && s.value.includes("5000"))).toBe(true);
    expect(product!.images.length).toBeGreaterThan(0);
    expect(product!.related.length).toBeGreaterThan(0);
    expect(product!.seo?.title).toContain("کولر آبی سلولزی اسنوا");
    expect(product!.breadcrumbs[0].href).toBe("/");
  });

  it("returns variants for a multi-variant product", async () => {
    const product = await getProductPage("akhwan-split-18000");
    expect(product).not.toBeNull();
    expect(product!.variants).toHaveLength(2);
    expect(product!.variants[0].stock).toBe("in_stock");
    expect(product!.variants[0].priceRial).toBeLessThan(product!.variants[1].priceRial);
  });

  it("returns stock status including out-of-stock and low-stock", async () => {
    const outOfStock = await getProductPage("parskhazar-air-cooler-3000");
    expect(outOfStock!.variants[0].stock).toBe("out_of_stock");

    const low = await getProductPage("snowa-panel-heater-1200");
    expect(low!.variants[0].stock).toBe("low_stock");
  });

  it("returns null for unknown or unpublished slugs", async () => {
    expect(await getProductPage("does-not-exist")).toBeNull();
    expect(await getCategoryPage("does-not-exist")).toBeNull();
  });

  it("builds category page data with configurable filters", async () => {
    const category = await getCategoryPage("air-coolers");
    expect(category).not.toBeNull();
    expect(category!.description).toBeTruthy();
    expect(category!.filterConfig.attributes.map((a) => a.code)).toContain("energy_class");
    expect(category!.filterConfig.brands.map((b) => b.slug)).toContain("snowa");
    expect(category!.seo?.title).toContain("کولر آبی");
  });

  it("filters category products by a configurable attribute option", async () => {
    const category = await getCategoryPage("air-coolers");
    expect(category).not.toBeNull();

    const classAttr = category!.filterConfig.attributes.find((a) => a.code === "energy_class")!;
    const aPlusPlus = classAttr.options.find((o) => o.value === "A++")!;

    const parsed = parseProductFilters(
      { "attr.energy_class": "A++" },
      category!.filterConfig,
    );
    expect(parsed.attributeSelections).toHaveLength(1);

    const result = await listCategoryProducts({
      categorySlug: "air-coolers",
      filters: parsed,
    });
    expect(result.total).toBe(1);
    expect(result.products[0].slug).toBe("parskhazar-air-cooler-3000");

    const serialized = toSerializedFilters(parsed, category!.filterConfig);
    expect(serialized.attributes.energy_class).toEqual(["A++"]);
    expect(aPlusPlus.value).toBe("A++");
  });

  it("ignores unknown filter options and brands", async () => {
    const category = await getCategoryPage("air-coolers");
    const parsed = parseProductFilters(
      { "attr.energy_class": "Z++", brand: "unknown-brand" },
      category!.filterConfig,
    );
    expect(parsed.attributeSelections).toHaveLength(0);
    expect(parsed.brandIds).toHaveLength(0);
  });

  it("searches with Persian normalization (Arabic letters, ZWNJ)", async () => {
    const result = await searchProducts("كولر\u200cآبي");
    expect(result.total).toBeGreaterThanOrEqual(3);
    expect(result.products.some((p) => p.slug === "snowa-air-cooler-5000")).toBe(true);
    expect(result.categories.some((c) => c.slug === "air-coolers")).toBe(true);
  });

  it("returns no results for an unmatched query", async () => {
    const result = await searchProducts("یخچال");
    expect(result.total).toBe(0);
    expect(result.products).toHaveLength(0);
  });

  it("suggests products and categories for autocomplete", async () => {
    const suggestion = await suggestSearch("اسپیلت");
    expect(suggestion.categories.some((c) => c.slug === "split-ac")).toBe(true);
    expect(suggestion.products.length).toBeGreaterThan(0);
  });

  it("provides sitemap entries", async () => {
    const sitemap = await getSitemapData();
    // 6 root categories + 10 subcategories.
    expect(sitemap.categories).toHaveLength(16);
    expect(sitemap.products).toHaveLength(15);
  });
});
