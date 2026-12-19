/**
 * Catalog import for Tasisat Markazi.
 *
 * Usage: npm run db:seed [-- path/to/product.sql]
 * Reads the scraped product.sql export and loads its products, categories and
 * brands into the application catalog schema.
 * Idempotent: truncates catalog tables and re-inserts the dataset.
 * Refuses to run in production unless SEED_FORCE=1.
 */
import { randomUUID } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { sql } from "drizzle-orm";
import { closeDb, getDb } from "../src/db/client";
import {
  brands,
  categories,
  inventory,
  inventoryMovements,
  mediaAssets,
  productCategories,
  productImages,
  productRelations,
  productVariants,
  products,
} from "../src/db/schema";
import { normalizePersian } from "../src/lib/persian";

if (!process.env.DATABASE_URL && existsSync(".env.local")) {
  process.loadEnvFile(".env.local");
}

type SqlValue = string | number | null;

type InsertStatement = {
  table: string;
  columns: string[];
  rows: SqlValue[][];
};

function parseInsertStatements(input: string): InsertStatement[] {
  const statements: InsertStatement[] = [];
  let cursor = 0;
  const n = input.length;

  while (cursor < n) {
    const start = input.indexOf('INSERT INTO "', cursor);
    if (start === -1) break;

    let p = start + 'INSERT INTO "'.length;
    const tableEnd = input.indexOf('"', p);
    const table = input.slice(p, tableEnd);

    const colsStart = input.indexOf("(", tableEnd);
    const colsEnd = input.indexOf(")", colsStart);
    const columns = input
      .slice(colsStart + 1, colsEnd)
      .split(",")
      .map((column) => column.trim().replace(/^"|"$/g, ""));

    p = input.indexOf("VALUES", colsEnd) + "VALUES".length;
    const rows: SqlValue[][] = [];

    while (p < n) {
      while (p < n && /[\s,]/.test(input[p])) p += 1;
      if (input[p] === ";") {
        p += 1;
        break;
      }
      if (input[p] !== "(") break;
      p += 1;

      const row: SqlValue[] = [];
      while (p < n) {
        while (p < n && /\s/.test(input[p])) p += 1;

        if (input[p] === "'") {
          p += 1;
          let value = "";
          while (p < n) {
            if (input[p] === "'") {
              if (input[p + 1] === "'") {
                value += "'";
                p += 2;
              } else {
                p += 1;
                break;
              }
            } else {
              value += input[p];
              p += 1;
            }
          }
          row.push(value);
        } else if (input.slice(p, p + 4).toUpperCase() === "NULL") {
          row.push(null);
          p += 4;
        } else {
          const valueStart = p;
          while (p < n && input[p] !== "," && input[p] !== ")") p += 1;
          const token = input.slice(valueStart, p).trim();
          const asNumber = Number(token);
          row.push(token !== "" && Number.isFinite(asNumber) ? asNumber : token);
        }

        while (p < n && /\s/.test(input[p])) p += 1;
        if (input[p] === ",") {
          p += 1;
          continue;
        }
        if (input[p] === ")") {
          p += 1;
          break;
        }
      }
      rows.push(row);
    }

    statements.push({ table, columns, rows });
    cursor = p;
  }

  return statements;
}

function rowGetter(columns: string[]) {
  const index = new Map(columns.map((column, i) => [column, i]));
  return (row: SqlValue[], name: string): SqlValue => {
    const at = index.get(name);
    return at === undefined ? null : (row[at] ?? null);
  };
}

function cleanText(value: SqlValue): string | null {
  if (typeof value !== "string") return null;
  const cleaned = value
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/\s+/g, " ")
    .trim();
  return cleaned.length > 0 ? cleaned : null;
}

function makeShortDescription(text: string | null): string | null {
  if (!text) return null;
  if (text.length <= 180) return text;
  const slice = text.slice(0, 180);
  const lastSpace = slice.lastIndexOf(" ");
  return `${slice.slice(0, lastSpace > 120 ? lastSpace : 180).trim()}…`;
}

function cleanBrandName(raw: string): string {
  const primary = raw.split("|")[0].trim();
  const cleaned = primary
    .replace(/^خرید محصولات\s+/, "")
    .replace(/\s+با بهترین قیمت.*$/, "")
    .trim();
  return cleaned || primary || raw.trim();
}

function asciiSlug(value: string): string | null {
  const slug = value
    .toLowerCase()
    .match(/[a-z0-9]+/g)
    ?.join("-");
  return slug && slug.length > 0 ? slug : null;
}

function mimeTypeForUrl(url: string): string {
  let pathname = url;
  try {
    pathname = new URL(url).pathname;
  } catch {
    // keep the raw value
  }
  const ext = pathname.split(".").pop()?.toLowerCase() ?? "";
  if (ext === "png") return "image/png";
  if (ext === "webp") return "image/webp";
  if (ext === "gif") return "image/gif";
  return "image/jpeg";
}

function productSlugFromUrl(canonicalUrl: string): string {
  const stripped = canonicalUrl.replace(/\/+$/, "");
  const segment = stripped.slice(stripped.lastIndexOf("/") + 1);
  try {
    return decodeURIComponent(segment).trim();
  } catch {
    return segment.trim();
  }
}

function categorySlugFromSource(raw: string, fallback: string): string {
  const slug = raw.trim();
  if (!slug) return fallback;
  return slug;
}

async function seed() {
  if (process.env.NODE_ENV === "production" && process.env.SEED_FORCE !== "1") {
    throw new Error("Refusing to seed in production. Set SEED_FORCE=1 to override.");
  }

  const sqlPath = path.resolve(process.argv[2] ?? "product.sql");
  if (!existsSync(sqlPath)) {
    throw new Error(`SQL export not found at ${sqlPath}`);
  }
  const statements = parseInsertStatements(readFileSync(sqlPath, "utf8"));
  if (statements.length === 0) {
    throw new Error(`No INSERT statements found in ${sqlPath}`);
  }

  const statementFor = (table: string) => {
    const matches = statements.filter((statement) => statement.table === table);
    if (matches.length === 0) return null;
    return {
      columns: matches[0].columns,
      rows: matches.flatMap((statement) => statement.rows),
    };
  };

  const categorySource = statementFor("categories");
  const productSource = statementFor("products");
  const linkSource = statementFor("product_categories");
  if (!categorySource || !productSource || !linkSource) {
    throw new Error("Expected categories, products and product_categories inserts in SQL export.");
  }

  const getCategory = rowGetter(categorySource.columns);
  const getProduct = rowGetter(productSource.columns);
  const getLink = rowGetter(linkSource.columns);

  // ---- Categories and brand tree ----
  const categoryById = new Map<string, { row: SqlValue[]; depth: number; inBrandTree: boolean }>();
  const parentOf = new Map<string, string | null>();
  for (const row of categorySource.rows) {
    const id = getCategory(row, "id") as string;
    parentOf.set(id, (getCategory(row, "parent_id") as string | null) ?? null);
  }

  function depthOf(id: string): number {
    let depth = 0;
    let current = parentOf.get(id) ?? null;
    const seen = new Set<string>();
    while (current && !seen.has(current)) {
      seen.add(current);
      depth += 1;
      current = parentOf.get(current) ?? null;
    }
    return depth;
  }

  function inBrandTree(id: string): boolean {
    let current: string | null = id;
    const seen = new Set<string>();
    while (current && !seen.has(current)) {
      seen.add(current);
      const row = categorySource!.rows.find((candidate) => getCategory(candidate, "id") === current);
      if (row && getCategory(row, "slug") === "brands" && parentOf.get(current) === null) {
        return true;
      }
      current = parentOf.get(current) ?? null;
    }
    return false;
  }

  for (const row of categorySource.rows) {
    const id = getCategory(row, "id") as string;
    categoryById.set(id, { row, depth: depthOf(id), inBrandTree: inBrandTree(id) });
  }

  const categoryRows = categorySource.rows
    .filter((row) => {
      const id = getCategory(row, "id") as string;
      return !categoryById.get(id)!.inBrandTree;
    })
    .map((row, sourceIndex) => {
      const id = getCategory(row, "id") as string;
      const rawSlug = (getCategory(row, "slug") as string | null) ?? "";
      const slug = categorySlugFromSource(rawSlug, id);
      const parentId = getCategory(row, "parent_id") as string | null;
      const parent = parentId ? categoryById.get(parentId) : undefined;
      return {
        id,
        slug,
        name: ((getCategory(row, "name") as string | null) ?? slug).trim(),
        description: null as string | null,
        status: "published" as const,
        imageId: null as string | null,
        sortOrder: sourceIndex,
        parentId: parent && !parent.inBrandTree ? parentId : null,
        depth: categoryById.get(id)!.depth,
      };
    })
    .sort((a, b) => a.depth - b.depth);

  const categoryIdSet = new Set(categoryRows.map((category) => category.id));

  // ---- Brands from the scraped brand category tree + product brand fields ----
  type BrandEntity = { id: string; slug: string; name: string };
  const brandEntities: BrandEntity[] = [];
  const brandByNormName = new Map<string, BrandEntity>();
  const brandBySlug = new Map<string, BrandEntity>();
  const brandBySourceCategory = new Map<string, BrandEntity>();
  const usedBrandSlugs = new Set<string>();

  function registerBrand(slugRaw: string, nameRaw: string): BrandEntity {
    const name = cleanBrandName(nameRaw);
    const baseSlug = slugRaw.trim().toLowerCase() || asciiSlug(name) || `brand-${brandEntities.length + 1}`;
    let slug = baseSlug;
    let suffix = 2;
    while (usedBrandSlugs.has(slug)) {
      slug = `${baseSlug}-${suffix}`;
      suffix += 1;
    }
    usedBrandSlugs.add(slug);
    const entity: BrandEntity = { id: randomUUID(), slug, name };
    brandEntities.push(entity);
    brandByNormName.set(normalizePersian(name), entity);
    brandBySlug.set(slug.toLowerCase(), entity);
    return entity;
  }

  for (const row of categorySource.rows) {
    const id = getCategory(row, "id") as string;
    const info = categoryById.get(id)!;
    if (!info.inBrandTree) continue;
    const parentId = getCategory(row, "parent_id") as string | null;
    if (parentId === null) continue; // the "brands" container itself

    const slug = (getCategory(row, "slug") as string | null) ?? "";
    const name = (getCategory(row, "name") as string | null) ?? slug;
    const entity = registerBrand(slug, name);
    brandBySourceCategory.set(id, entity);
  }

  function resolveBrandForProduct(
    brandField: string | null,
    linkedBrandCategoryIds: string[],
  ): BrandEntity | null {
    if (brandField && brandField.trim().length > 0) {
      const text = brandField.trim();
      const normalized = normalizePersian(text);
      const direct = brandByNormName.get(normalized) ?? brandBySlug.get(text.toLowerCase());
      if (direct) return direct;

      const slug = asciiSlug(text);
      const generic = /پکیج|فیلتر|محلول|رادیاتور|کولر|پمپ|شیر|دیگ|بویلر/.test(text);
      if (slug && !generic) {
        return registerBrand(slug, text);
      }
    }

    if (linkedBrandCategoryIds.length > 0) {
      const deepest = [...linkedBrandCategoryIds].sort(
        (a, b) => categoryById.get(b)!.depth - categoryById.get(a)!.depth,
      )[0];
      const entity = brandBySourceCategory.get(deepest);
      if (entity) return entity;
    }
    return null;
  }

  // ---- Products transform ----
  const usedSkus = new Set<string>();
  const usedSlugs = new Set<string>();
  const mediaUrlSet = new Set<string>();

  type ProductPlan = {
    id: string;
    slug: string;
    sku: string;
    name: string;
    brand: BrandEntity | null;
    brandName: string | null;
    description: string | null;
    shortDescription: string | null;
    priceRial: number | null;
    inStock: boolean;
    publishAt: Date;
    categoryIds: string[];
    imageUrls: string[];
    searchText: string;
  };

  const productPlans: ProductPlan[] = [];

  for (const row of productSource.rows) {
    const id = getProduct(row, "id") as string;
    const name = ((getProduct(row, "name") as string | null) ?? "").trim() || id;
    const canonicalUrl = (getProduct(row, "canonical_url") as string | null) ?? "";
    const rawSlug = productSlugFromUrl(canonicalUrl) || id;
    let slug = rawSlug;
    if (usedSlugs.has(slug)) {
      slug = `${rawSlug}-${id.slice(0, 8)}`;
      let suffix = 2;
      while (usedSlugs.has(slug)) {
        slug = `${rawSlug}-${id.slice(0, 8)}-${suffix}`;
        suffix += 1;
      }
    }
    usedSlugs.add(slug);

    const rawSku = ((getProduct(row, "sku") as string | null) ?? "").trim();
    let sku = rawSku && rawSku.length <= 64 && !usedSkus.has(rawSku) ? rawSku : `TM-${id.slice(0, 8)}`;
    let skuSuffix = 2;
    while (usedSkus.has(sku)) {
      sku = `TM-${id.slice(0, 8)}-${skuSuffix}`;
      skuSuffix += 1;
    }
    usedSkus.add(sku);

    const description = cleanText(getProduct(row, "description"));
    const priceValue = getProduct(row, "price");
    const priceRial = priceValue === null ? null : Math.round(Number(priceValue));
    const availability = ((getProduct(row, "availability") as string | null) ?? "").toLowerCase();
    const inStock = !availability.includes("outofstock");
    const updatedAtRaw = (getProduct(row, "updated_at") as string | null) ?? null;
    const publishAt = updatedAtRaw ? new Date(updatedAtRaw) : new Date();

    productPlans.push({
      id,
      slug,
      sku,
      name,
      brand: null,
      brandName: null,
      description,
      shortDescription: makeShortDescription(description),
      priceRial: priceRial !== null && Number.isFinite(priceRial) ? priceRial : null,
      inStock,
      publishAt,
      categoryIds: [],
      imageUrls: [],
      searchText: "",
    });
  }

  const planById = new Map(productPlans.map((plan) => [plan.id, plan]));

  // Attach category links and brand hints.
  const linkedBrandCategoryIds = new Map<string, string[]>();
  for (const row of linkSource.rows) {
    const productId = getLink(row, "product_id") as string;
    const categoryId = getLink(row, "category_id") as string;
    const plan = planById.get(productId);
    if (!plan) continue;
    const info = categoryById.get(categoryId);
    if (!info) continue;
    if (info.inBrandTree) {
      if (brandBySourceCategory.has(categoryId)) {
        const list = linkedBrandCategoryIds.get(productId) ?? [];
        list.push(categoryId);
        linkedBrandCategoryIds.set(productId, list);
      }
      continue;
    }
    if (categoryIdSet.has(categoryId) && !plan.categoryIds.includes(categoryId)) {
      plan.categoryIds.push(categoryId);
    }
  }

  for (const row of productSource.rows) {
    const id = getProduct(row, "id") as string;
    const plan = planById.get(id)!;
    const brandField = (getProduct(row, "brand") as string | null) ?? null;
    const brand = resolveBrandForProduct(brandField, linkedBrandCategoryIds.get(id) ?? []);
    plan.brand = brand;
    plan.brandName = brand?.name ?? null;

    const imageUrls = JSON.parse((getProduct(row, "image_urls") as string | null) ?? "[]") as unknown;
    const urls = Array.isArray(imageUrls)
      ? imageUrls.filter(
          (url): url is string =>
            typeof url === "string" &&
            url.startsWith("http") &&
            !url.includes("woocommerce-placeholder"),
        )
      : [];
    plan.imageUrls = [...new Set(urls)];
    for (const url of plan.imageUrls) mediaUrlSet.add(url);

    const categoryNames = plan.categoryIds
      .map((categoryId) => categoryRows.find((category) => category.id === categoryId)?.name)
      .filter((value): value is string => Boolean(value));
    const searchParts = [
      plan.name,
      plan.brandName ?? "",
      ...categoryNames,
      plan.shortDescription ?? "",
    ];
    plan.searchText = normalizePersian(searchParts.join(" "));
  }

  // ---- Database inserts ----
  const db = getDb();

  await db.transaction(async (tx) => {
    await tx.execute(sql`
      TRUNCATE TABLE
        product_relations, product_faqs, product_images, product_attribute_values,
        product_categories, product_variants, inventory_movements, inventory,
        products, category_attributes, attribute_options, attributes,
        categories, brands, media_assets, seo_meta, search_queries
      RESTART IDENTITY CASCADE
    `);

    // Media assets first so product images can reference them.
    const mediaRows: { id: string; key: string }[] = [];
    const mediaValues = [...mediaUrlSet].map((url) => ({
      key: url,
      mimeType: mimeTypeForUrl(url),
      sizeBytes: 0,
      altText: null as string | null,
    }));
    for (let i = 0; i < mediaValues.length; i += 200) {
      const inserted = await tx
        .insert(mediaAssets)
        .values(mediaValues.slice(i, i + 200))
        .returning({ id: mediaAssets.id, key: mediaAssets.key });
      mediaRows.push(...inserted);
    }
    const mediaByUrl = new Map(mediaRows.map((media) => [media.key, media.id]));

    // Brands.
    for (let i = 0; i < brandEntities.length; i += 200) {
      await tx.insert(brands).values(
        brandEntities.slice(i, i + 200).map((brand) => ({
          id: brand.id,
          slug: brand.slug,
          name: brand.name,
        })),
      );
    }
    const brandById = new Map(brandEntities.map((brand) => [brand.id, brand]));

    // Categories (parents before children; source rows are already ordered).
    for (let i = 0; i < categoryRows.length; i += 200) {
      await tx.insert(categories).values(
        categoryRows.slice(i, i + 200).map((category) => ({
          id: category.id,
          slug: category.slug,
          name: category.name,
          description: category.description,
          status: category.status,
          imageId: category.imageId,
          sortOrder: category.sortOrder,
          parentId: category.parentId,
        })),
      );
    }

    // Products.
    for (let i = 0; i < productPlans.length; i += 200) {
      await tx.insert(products).values(
        productPlans.slice(i, i + 200).map((plan) => ({
          id: plan.id,
          slug: plan.slug,
          sku: plan.sku,
          name: plan.name,
          brandId: plan.brand?.id ?? null,
          status: "published" as const,
          publishAt: plan.publishAt,
          shortDescription: plan.shortDescription,
          longDescription: plan.description,
          searchText: plan.searchText,
          warrantyInfo: null as string | null,
          shippingInfo: null as string | null,
        })),
      );
    }

    // Product categories (mark the deepest linked category as primary).
    const productCategoryValues: {
      productId: string;
      categoryId: string;
      isPrimary: boolean;
    }[] = [];
    const categoryDepthById = new Map(categoryRows.map((category) => [category.id, depthOf(category.id)]));
    for (const plan of productPlans) {
      let primaryId: string | null = null;
      let primaryDepth = -1;
      for (const categoryId of plan.categoryIds) {
        const depth = categoryDepthById.get(categoryId) ?? 0;
        if (depth > primaryDepth) {
          primaryDepth = depth;
          primaryId = categoryId;
        }
      }
      for (const categoryId of plan.categoryIds) {
        productCategoryValues.push({
          productId: plan.id,
          categoryId,
          isPrimary: categoryId === primaryId,
        });
      }
    }
    for (let i = 0; i < productCategoryValues.length; i += 300) {
      await tx.insert(productCategories).values(productCategoryValues.slice(i, i + 300));
    }

    // Product images.
    const productImageValues: {
      productId: string;
      mediaId: string;
      sortOrder: number;
      altText: string;
    }[] = [];
    for (const plan of productPlans) {
      plan.imageUrls.forEach((url, index) => {
        const mediaId = mediaByUrl.get(url);
        if (!mediaId) return;
        productImageValues.push({
          productId: plan.id,
          mediaId,
          sortOrder: index,
          altText: `${plan.name} - تصویر ${index + 1}`,
        });
      });
    }
    for (let i = 0; i < productImageValues.length; i += 300) {
      await tx.insert(productImages).values(productImageValues.slice(i, i + 300));
    }

    // Variants + inventory + initial movement for priced products.
    const variantValues: {
      id: string;
      productId: string;
      sku: string;
      priceRial: number;
      compareAtRial: number | null;
      attributes: Record<string, string>;
      isDefault: boolean;
    }[] = [];
    const inventoryValues: {
      variantId: string;
      onHand: number;
      reserved: number;
      lowStockThreshold: number;
    }[] = [];
    const movementValues: {
      variantId: string;
      delta: number;
      type: "receipt";
      reason: string;
    }[] = [];

    for (const plan of productPlans) {
      if (plan.priceRial === null) continue;
      const variantId = randomUUID();
      variantValues.push({
        id: variantId,
        productId: plan.id,
        sku: plan.sku,
        priceRial: plan.priceRial,
        compareAtRial: null,
        attributes: {},
        isDefault: true,
      });
      const onHand = plan.inStock ? 10 : 0;
      inventoryValues.push({
        variantId,
        onHand,
        reserved: 0,
        lowStockThreshold: 3,
      });
      if (onHand > 0) {
        movementValues.push({
          variantId,
          delta: onHand,
          type: "receipt",
          reason: "ورود اولیه (product.sql)",
        });
      }
    }
    for (let i = 0; i < variantValues.length; i += 200) {
      await tx.insert(productVariants).values(variantValues.slice(i, i + 200));
    }
    for (let i = 0; i < inventoryValues.length; i += 200) {
      await tx.insert(inventory).values(inventoryValues.slice(i, i + 200));
    }
    for (let i = 0; i < movementValues.length; i += 200) {
      await tx.insert(inventoryMovements).values(movementValues.slice(i, i + 200));
    }

    // Related products: up to 8 per product from the same root category.
    const rootOfCategory = (categoryId: string): string => {
      let current = categoryId;
      const seen = new Set<string>();
      while (!seen.has(current)) {
        seen.add(current);
        const parentId = parentOf.get(current) ?? null;
        if (!parentId || !categoryIdSet.has(parentId)) break;
        current = parentId;
      }
      return current;
    };
    const productsByRoot = new Map<string, string[]>();
    for (const plan of productPlans) {
      if (plan.categoryIds.length === 0) continue;
      let deepest = plan.categoryIds[0];
      for (const categoryId of plan.categoryIds) {
        if ((categoryDepthById.get(categoryId) ?? 0) > (categoryDepthById.get(deepest) ?? 0)) {
          deepest = categoryId;
        }
      }
      const root = rootOfCategory(deepest);
      const list = productsByRoot.get(root) ?? [];
      list.push(plan.id);
      productsByRoot.set(root, list);
    }
    const relationValues: { productId: string; relatedId: string; type: "related" }[] = [];
    for (const ids of productsByRoot.values()) {
      for (const productId of ids) {
        let added = 0;
        for (const relatedId of ids) {
          if (relatedId === productId) continue;
          relationValues.push({ productId, relatedId, type: "related" });
          added += 1;
          if (added >= 8) break;
        }
      }
    }
    for (let i = 0; i < relationValues.length; i += 300) {
      await tx.insert(productRelations).values(relationValues.slice(i, i + 300));
    }

    // Silence unused variable warning while keeping the brand map handy for debugging.
    void brandById;
  });

  console.log(
    `Import complete: ${categoryRows.length} categories, ${brandEntities.length} brands, ${productPlans.length} products, ${mediaUrlSet.size} images.`,
  );
}

seed()
  .catch((error) => {
    console.error("Import failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await closeDb();
  });
