import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import * as repo from "@/src/repositories/catalog";
import { findSeoMeta, type SeoMetaRow } from "@/src/repositories/seo";
import { normalizePersian, tokenizePersian } from "@/src/lib/persian";
import {
  PAGE_SIZE,
  type FilterConfig,
  type ParsedFilters,
  type SortKey,
} from "@/src/lib/product-filters";
import React from "react";

export type StockStatus = "in_stock" | "low_stock" | "out_of_stock";

export type ProductCard = {
  id: string;
  slug: string;
  name: string;
  brandName: string | null;
  brandSlug: string | null;
  category: { slug: string; name: string } | null;
  priceRial: number | null;
  compareAtRial: number | null;
  stock: StockStatus;
  image: { key: string; alt: string } | null;
};

export type ProductListResult = {
  products: ProductCard[];
  total: number;
  page: number;
  totalPages: number;
  pageSize: number;
};

export type NavCategory = { slug: string; name: string };

export type HomeCategory = {
  slug: string;
  name: string;
  imageKey: string | null;
};

export type HomeTrust = { slug: string };

export type HomeTrustCard = {
  slug: string;
  name: string;
  icon: React.ReactNode;
  description: string;
};

export type NavBrand = { slug: string; name: string };

export type NavSubcategory = {
  slug: string;
  name: string;
  description: string | null;
  brands: NavBrand[];
  children: NavSubcategory[];
};

export type NavMenuCategory = {
  slug: string;
  name: string;
  description: string | null;
  imageKey: string | null;
  subcategories: NavSubcategory[];
  brands: NavBrand[];
};

export type HomeData = {
  categories: HomeCategory[];
  newest: ProductCard[];
  offers: ProductCard[];
};

export type CategoryPageData = {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  imageKey: string | null;
  breadcrumbs: { name: string; href: string }[];
  children: { slug: string; name: string }[];
  filterConfig: FilterConfig;
  seo: SeoMetaRow | null;
};

export type BrandPageData = {
  id: string;
  slug: string;
  name: string;
  logo: { key: string; alt: string } | null;
  breadcrumbs: { name: string; href: string }[];
  filterConfig: FilterConfig;
  seo: SeoMetaRow | null;
};

export type ProductVariantView = {
  id: string;
  sku: string;
  priceRial: number;
  compareAtRial: number | null;
  stock: StockStatus;
  attributes: Record<string, string>;
};

export type ProductSpec = { name: string; value: string };

export type ProductPageData = {
  id: string;
  slug: string;
  name: string;
  sku: string;
  brand: { name: string; slug: string } | null;
  shortDescription: string | null;
  longDescription: string | null;
  warrantyInfo: string | null;
  shippingInfo: string | null;
  variants: ProductVariantView[];
  specs: ProductSpec[];
  images: { key: string; alt: string }[];
  categories: { slug: string; name: string }[];
  faqs: { question: string; answer: string }[];
  related: ProductCard[];
  breadcrumbs: { name: string; href: string }[];
  seo: SeoMetaRow | null;
};

export type SearchResult = {
  query: string;
  normalizedQuery: string;
  products: ProductCard[];
  categories: { slug: string; name: string }[];
  total: number;
};

export type SearchSuggestion = {
  products: { slug: string; name: string }[];
  categories: { slug: string; name: string }[];
};

function computeStock(
  onHand: number | null,
  reserved: number | null,
  lowThreshold: number | null,
): StockStatus {
  const available = (onHand ?? 0) - (reserved ?? 0);
  if (available <= 0) return "out_of_stock";
  if (lowThreshold !== null && available <= lowThreshold) return "low_stock";
  return "in_stock";
}

async function toCards(rows: repo.ProductListRow[]): Promise<ProductCard[]> {
  const ids = rows.map((r) => r.id);
  const [images, cats] = await Promise.all([
    repo.getProductImagesForList(ids),
    repo.getPrimaryCategoriesForList(ids),
  ]);
  return rows.map((row) => {
    const image = images.get(row.id) ?? null;
    return {
      id: row.id,
      slug: row.slug,
      name: row.name,
      brandName: row.brandName,
      brandSlug: row.brandSlug,
      category: cats.get(row.id) ?? null,
      priceRial: row.priceRial,
      compareAtRial: row.compareAtRial,
      // Unpriced products have no variant/inventory row and are sold by phone.
      stock:
        row.priceRial === null
          ? "in_stock"
          : computeStock(row.onHand, row.reserved, row.lowStockThreshold),
      image: image ? { key: image.key, alt: image.alt ?? row.name } : null,
    } satisfies ProductCard;
  });
}

export async function getNavCategories(): Promise<NavCategory[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("catalog:categories");

  const all = await repo.listPublishedCategories();
  return all
    .filter((cat) => cat.parentId === null)
    .map((cat) => ({ slug: cat.slug, name: cat.name }));
}

function collectSubtreeIds(
  categories: { id: string; parentId: string | null }[],
  rootId: string,
): string[] {
  const ids = new Set<string>([rootId]);
  let expanded = true;
  while (expanded) {
    expanded = false;
    for (const category of categories) {
      if (
        category.parentId &&
        ids.has(category.parentId) &&
        !ids.has(category.id)
      ) {
        ids.add(category.id);
        expanded = true;
      }
    }
  }
  return [...ids];
}

function sortBrands(brands: NavBrand[]): NavBrand[] {
  return [...brands].sort((a, b) => a.name.localeCompare(b.name, "fa"));
}

export async function getNavMenu(): Promise<NavMenuCategory[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("catalog:categories", "catalog:products");

  const [categories, categoryBrands] = await Promise.all([
    repo.listPublishedCategories(),
    repo.listCategoryBrands(),
  ]);

  const brandsByCategory = new Map<string, NavBrand[]>();
  for (const row of categoryBrands) {
    const list = brandsByCategory.get(row.categoryId) ?? [];
    if (!list.some((brand) => brand.slug === row.brandSlug)) {
      list.push({ slug: row.brandSlug, name: row.brandName });
    }
    brandsByCategory.set(row.categoryId, list);
  }

  const childrenByParent = new Map<string, typeof categories>();
  for (const category of categories) {
    if (!category.parentId) continue;
    const list = childrenByParent.get(category.parentId) ?? [];
    list.push(category);
    childrenByParent.set(category.parentId, list);
  }

  const buildSubcategory = (
    category: (typeof categories)[number],
  ): NavSubcategory => ({
    slug: category.slug,
    name: category.name,
    description: category.description,
    brands: sortBrands(brandsByCategory.get(category.id) ?? []),
    children: (childrenByParent.get(category.id) ?? []).map(buildSubcategory),
  });

  const collectBrands = (
    nodes: NavSubcategory[],
    into: Map<string, NavBrand>,
  ) => {
    for (const node of nodes) {
      for (const brand of node.brands) into.set(brand.slug, brand);
      collectBrands(node.children, into);
    }
  };

  const roots = categories.filter((cat) => cat.parentId === null);

  return roots.map((root) => {
    const subcategories = (childrenByParent.get(root.id) ?? []).map(
      buildSubcategory,
    );

    const union = new Map<string, NavBrand>();
    for (const brand of brandsByCategory.get(root.id) ?? [])
      union.set(brand.slug, brand);
    collectBrands(subcategories, union);

    return {
      slug: root.slug,
      name: root.name,
      description: root.description,
      imageKey: root.imageKey,
      subcategories,
      brands: sortBrands([...union.values()]),
    };
  });
}

export async function getHomeData(): Promise<HomeData> {
  "use cache";
  cacheLife("hours");
  cacheTag("catalog:categories", "catalog:products");

  const categories = await repo.listPublishedCategories();
  const roots = categories
    .filter((cat) => cat.parentId === null)
    .slice(0, 6)
    .map((cat) => ({ slug: cat.slug, name: cat.name, imageKey: cat.imageKey }));

  const [newestRows, offerRows] = await Promise.all([
    repo.listProductRows({ sort: "newest", page: 1, pageSize: 8 }),
    repo.listProductRows({
      sort: "newest",
      page: 1,
      pageSize: 4,
      onSaleOnly: true,
    }),
  ]);

  const [newest, offers] = await Promise.all([
    toCards(newestRows.rows),
    toCards(offerRows.rows),
  ]);

  return { categories: roots, newest, offers };
}

export async function getProductsPage(input: {
  sort: SortKey;
  page: number;
}): Promise<ProductListResult> {
  "use cache";
  cacheLife("minutes");
  cacheTag("catalog:products");

  const { rows, total } = await repo.listProductRows({
    sort: input.sort,
    page: input.page,
    pageSize: PAGE_SIZE,
  });
  const products = await toCards(rows);
  return {
    products,
    total,
    page: input.page,
    totalPages: Math.max(1, Math.ceil(total / PAGE_SIZE)),
    pageSize: PAGE_SIZE,
  };
}

export async function getCategoryPage(
  slug: string,
): Promise<CategoryPageData | null> {
  "use cache";
  cacheLife("hours");
  cacheTag("catalog:categories", `catalog:category:${slug}`);

  const category = await repo.findPublishedCategoryBySlug(slug);
  if (!category) return null;

  const [allCategories, filterAttributes, seo] = await Promise.all([
    repo.listPublishedCategories(),
    repo.getCategoryFilterAttributes(category.id),
    findSeoMeta("category", category.id),
  ]);
  const subtreeIds = collectSubtreeIds(allCategories, category.id);
  const filterBrands = await repo.getBrandsInCategories(subtreeIds);

  const byId = new Map(allCategories.map((c) => [c.id, c]));
  const ancestors: { name: string; href: string }[] = [];
  let current = category.parentId ? byId.get(category.parentId) : undefined;
  while (current) {
    ancestors.unshift({
      name: current.name,
      href: `/categories/${current.slug}`,
    });
    current = current.parentId ? byId.get(current.parentId) : undefined;
  }

  const children = allCategories
    .filter((c) => c.parentId === category.id)
    .map((c) => ({ slug: c.slug, name: c.name }));

  return {
    id: category.id,
    slug: category.slug,
    name: category.name,
    description: category.description,
    imageKey: category.imageKey,
    breadcrumbs: [
      { name: "خانه", href: "/" },
      ...ancestors,
      { name: category.name, href: `/categories/${category.slug}` },
    ],
    children,
    filterConfig: {
      attributes: filterAttributes.map((attr) => ({
        id: attr.id,
        code: attr.code,
        name: attr.name,
        options: attr.options,
      })),
      brands: filterBrands,
    },
    seo,
  };
}

export async function listCategoryProducts(input: {
  categorySlug: string;
  filters: ParsedFilters;
}): Promise<ProductListResult> {
  "use cache";
  cacheLife("minutes");
  cacheTag("catalog:products");

  const category = await repo.findPublishedCategoryBySlug(input.categorySlug);
  if (!category) {
    return {
      products: [],
      total: 0,
      page: 1,
      totalPages: 1,
      pageSize: PAGE_SIZE,
    };
  }

  const allCategories = await repo.listPublishedCategories();
  const subtreeIds = collectSubtreeIds(allCategories, category.id);

  const { rows, total } = await repo.listProductRows({
    categoryIds: subtreeIds,
    brandIds: input.filters.brandIds,
    attributeSelections: input.filters.attributeSelections,
    sort: input.filters.sort,
    page: input.filters.page,
    pageSize: PAGE_SIZE,
  });
  const products = await toCards(rows);

  return {
    products,
    total,
    page: input.filters.page,
    totalPages: Math.max(1, Math.ceil(total / PAGE_SIZE)),
    pageSize: PAGE_SIZE,
  };
}

export async function getBrandPage(
  slug: string,
): Promise<BrandPageData | null> {
  "use cache";
  cacheLife("hours");
  cacheTag("catalog:brands", `catalog:brand:${slug}`);

  const brand = await repo.findBrandBySlug(slug);
  if (!brand) return null;

  const [brandCategories, seo] = await Promise.all([
    repo.getBrandCategories(brand.id),
    findSeoMeta("brand", brand.id),
  ]);
  const filterAttributes = await repo.getFilterAttributesForCategories(
    brandCategories.map((category) => category.id),
  );

  return {
    id: brand.id,
    slug: brand.slug,
    name: brand.name,
    logo: brand.logoKey ? { key: brand.logoKey, alt: brand.name } : null,
    breadcrumbs: [
      { name: "خانه", href: "/" },
      { name: brand.name, href: `/brands/${brand.slug}` },
    ],
    filterConfig: {
      attributes: filterAttributes.map((attr) => ({
        id: attr.id,
        code: attr.code,
        name: attr.name,
        options: attr.options,
      })),
      brands: [],
    },
    seo,
  };
}

export async function listBrandProducts(input: {
  brandSlug: string;
  filters: ParsedFilters;
}): Promise<ProductListResult> {
  "use cache";
  cacheLife("minutes");
  cacheTag("catalog:products");

  const brand = await repo.findBrandBySlug(input.brandSlug);
  if (!brand) {
    return {
      products: [],
      total: 0,
      page: 1,
      totalPages: 1,
      pageSize: PAGE_SIZE,
    };
  }

  const { rows, total } = await repo.listProductRows({
    brandIds: [brand.id],
    attributeSelections: input.filters.attributeSelections,
    sort: input.filters.sort,
    page: input.filters.page,
    pageSize: PAGE_SIZE,
  });
  const products = await toCards(rows);

  return {
    products,
    total,
    page: input.filters.page,
    totalPages: Math.max(1, Math.ceil(total / PAGE_SIZE)),
    pageSize: PAGE_SIZE,
  };
}

export async function searchProducts(rawQuery: string): Promise<SearchResult> {
  "use cache";
  cacheLife("minutes");
  cacheTag("catalog:search");

  const query = rawQuery.trim();
  const tokens = tokenizePersian(query);
  if (tokens.length === 0) {
    return {
      query,
      normalizedQuery: "",
      products: [],
      categories: [],
      total: 0,
    };
  }

  const [{ rows, total }, allCategories] = await Promise.all([
    repo.listProductRows({
      tokens,
      sort: "newest",
      page: 1,
      pageSize: 24,
    }),
    repo.listPublishedCategories(),
  ]);

  const products = await toCards(rows);
  const categories = allCategories
    .filter((cat) =>
      tokens.every((token) => normalizePersian(cat.name).includes(token)),
    )
    .slice(0, 8)
    .map((cat) => ({ slug: cat.slug, name: cat.name }));

  return {
    query,
    normalizedQuery: tokens.join(" "),
    products,
    categories,
    total,
  };
}

export async function suggestSearch(
  rawQuery: string,
): Promise<SearchSuggestion> {
  "use cache";
  cacheLife("minutes");
  cacheTag("catalog:search");

  const tokens = tokenizePersian(rawQuery);
  if (tokens.length === 0) return { products: [], categories: [] };

  const [{ rows }, allCategories] = await Promise.all([
    repo.listProductRows({ tokens, sort: "newest", page: 1, pageSize: 6 }),
    repo.listPublishedCategories(),
  ]);

  const categories = allCategories
    .filter((cat) =>
      tokens.every((token) => normalizePersian(cat.name).includes(token)),
    )
    .slice(0, 4)
    .map((cat) => ({ slug: cat.slug, name: cat.name }));

  return {
    products: rows.map((r) => ({ slug: r.slug, name: r.name })),
    categories,
  };
}

export async function getProductPage(
  slug: string,
): Promise<ProductPageData | null> {
  "use cache";
  cacheLife("hours");
  cacheTag("catalog:products", `catalog:product:${slug}`);

  const found = await repo.findPublishedProductBySlug(slug);
  if (!found) return null;

  const { product, brandName, brandSlug } = found;
  const [variants, specs, images, categories, faqs, relatedIds, seo] =
    await Promise.all([
      repo.getProductVariants(product.id),
      repo.getProductSpecs(product.id),
      repo.getProductImages(product.id),
      repo.getProductCategories(product.id),
      repo.getProductFaqs(product.id),
      repo.getRelatedProductIds(product.id),
      findSeoMeta("product", product.id),
    ]);

  const variantViews: ProductVariantView[] = variants.map((v) => ({
    id: v.id,
    sku: v.sku,
    priceRial: v.priceRial,
    compareAtRial: v.compareAtRial,
    stock: computeStock(v.onHand, v.reserved, v.lowStockThreshold),
    attributes:
      v.attributes && typeof v.attributes === "object"
        ? (v.attributes as Record<string, string>)
        : {},
  }));

  const specViews: ProductSpec[] = specs
    .map((s) => {
      let value: string | null = null;
      if (s.optionValue) value = s.optionValue;
      else if (s.valueNumber !== null && s.valueNumber !== undefined) {
        value = s.unit ? `${s.valueNumber} ${s.unit}` : String(s.valueNumber);
      } else if (s.valueText) value = s.valueText;
      return value ? { name: s.attributeName, value } : null;
    })
    .filter((s): s is ProductSpec => s !== null);

  const relatedRows = await repo.listProductRowsByIds(relatedIds);
  const related = await toCards(relatedRows);

  const primaryCategory =
    categories.find((c) => c.isPrimary) ?? categories[0] ?? null;
  const breadcrumbs: { name: string; href: string }[] = [
    { name: "خانه", href: "/" },
  ];
  if (primaryCategory) {
    // Include the category's ancestor chain (root > subcategory > product).
    const allCategories = await repo.listPublishedCategories();
    const byId = new Map(allCategories.map((c) => [c.id, c]));
    let cursor = allCategories.find((c) => c.slug === primaryCategory.slug);
    const chain: { name: string; href: string }[] = [];
    while (cursor) {
      chain.unshift({ name: cursor.name, href: `/categories/${cursor.slug}` });
      cursor = cursor.parentId ? byId.get(cursor.parentId) : undefined;
    }
    if (chain.length === 0) {
      chain.push({
        name: primaryCategory.name,
        href: `/categories/${primaryCategory.slug}`,
      });
    }
    breadcrumbs.push(...chain);
  }
  breadcrumbs.push({ name: product.name, href: `/products/${product.slug}` });

  return {
    id: product.id,
    slug: product.slug,
    name: product.name,
    sku: product.sku,
    brand: brandName && brandSlug ? { name: brandName, slug: brandSlug } : null,
    shortDescription: product.shortDescription,
    longDescription: product.longDescription,
    warrantyInfo: product.warrantyInfo,
    shippingInfo: product.shippingInfo,
    variants: variantViews,
    specs: specViews,
    images: images.map((img) => ({
      key: img.key,
      alt: img.alt ?? product.name,
    })),
    categories: categories.map((c) => ({ slug: c.slug, name: c.name })),
    faqs,
    related,
    breadcrumbs,
    seo,
  };
}
