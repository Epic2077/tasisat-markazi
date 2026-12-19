import "server-only";
import {
  and,
  asc,
  count,
  desc,
  eq,
  exists,
  ilike,
  inArray,
  isNull,
  lte,
  or,
  sql,
  type SQL,
} from "drizzle-orm";
import { getDb } from "@/src/db/client";
import {
  attributeOptions,
  attributes,
  brands,
  categories,
  categoryAttributes,
  inventory,
  mediaAssets,
  productAttributeValues,
  productCategories,
  productFaqs,
  productImages,
  productRelations,
  productVariants,
  products,
} from "@/src/db/schema";
import type { SortKey } from "@/src/lib/product-filters";

function escapeLike(value: string): string {
  return value.replace(/[\\%_]/g, "\\$&");
}

function publishedProductsCondition(): SQL {
  const now = new Date();
  return and(
    eq(products.status, "published"),
    isNull(products.deletedAt),
    or(isNull(products.publishAt), lte(products.publishAt, now)),
  )!;
}

export type ProductListQuery = {
  tokens?: string[];
  /** A category and its descendants (products are matched against any of them). */
  categoryIds?: string[];
  brandIds?: string[];
  attributeSelections?: { attributeId: string; optionIds: string[] }[];
  onSaleOnly?: boolean;
  sort: SortKey;
  page: number;
  pageSize: number;
};

export type ProductListRow = {
  id: string;
  slug: string;
  name: string;
  sku: string;
  shortDescription: string | null;
  brandName: string | null;
  brandSlug: string | null;
  priceRial: number | null;
  compareAtRial: number | null;
  onHand: number | null;
  reserved: number | null;
  lowStockThreshold: number | null;
};

function buildProductConditions(query: ProductListQuery): SQL[] {
  const conditions: SQL[] = [publishedProductsCondition()];

  if (query.categoryIds && query.categoryIds.length > 0) {
    const categoryIds = query.categoryIds;
    conditions.push(
      exists(
        getDb()
          .select({ one: sql`1` })
          .from(productCategories)
          .where(
            and(
              eq(productCategories.productId, products.id),
              inArray(productCategories.categoryId, categoryIds),
            ),
          ),
      ),
    );
  }

  if (query.brandIds && query.brandIds.length > 0) {
    conditions.push(inArray(products.brandId, query.brandIds));
  }

  for (const token of query.tokens ?? []) {
    conditions.push(ilike(products.searchText, `%${escapeLike(token)}%`));
  }

  for (const selection of query.attributeSelections ?? []) {
    const { attributeId, optionIds } = selection;
    if (optionIds.length === 0) continue;
    conditions.push(
      exists(
        getDb()
          .select({ one: sql`1` })
          .from(productAttributeValues)
          .where(
            and(
              eq(productAttributeValues.productId, products.id),
              eq(productAttributeValues.attributeId, attributeId),
              inArray(productAttributeValues.valueOptionId, optionIds),
            ),
          ),
      ),
    );
  }

  if (query.onSaleOnly) {
    conditions.push(
      sql`${productVariants.compareAtRial} is not null and ${productVariants.compareAtRial} > ${productVariants.priceRial}`,
    );
  }

  return conditions;
}

function productListSelect() {
  return getDb()
    .select({
      id: products.id,
      slug: products.slug,
      name: products.name,
      sku: products.sku,
      shortDescription: products.shortDescription,
      brandName: brands.name,
      brandSlug: brands.slug,
      priceRial: productVariants.priceRial,
      compareAtRial: productVariants.compareAtRial,
      onHand: inventory.onHand,
      reserved: inventory.reserved,
      lowStockThreshold: inventory.lowStockThreshold,
    })
    .from(products)
    .leftJoin(brands, eq(products.brandId, brands.id))
    .leftJoin(
      productVariants,
      and(
        eq(productVariants.productId, products.id),
        eq(productVariants.isDefault, true),
      ),
    )
    .leftJoin(inventory, eq(inventory.variantId, productVariants.id));
}

export async function listProductRows(
  query: ProductListQuery,
): Promise<{ rows: ProductListRow[]; total: number }> {
  const db = getDb();
  const conditions = and(...buildProductConditions(query));

  const countQuery = db
    .select({ total: count() })
    .from(products)
    .leftJoin(
      productVariants,
      and(
        eq(productVariants.productId, products.id),
        eq(productVariants.isDefault, true),
      ),
    )
    .where(conditions);

  const [{ total }] = await countQuery;

  let rowsQuery = productListSelect().where(conditions).$dynamic();

  switch (query.sort) {
    case "price_asc":
      rowsQuery = rowsQuery.orderBy(
        sql`${productVariants.priceRial} asc nulls last`,
        asc(products.id),
      );
      break;
    case "price_desc":
      rowsQuery = rowsQuery.orderBy(
        sql`${productVariants.priceRial} desc nulls last`,
        asc(products.id),
      );
      break;
    default:
      rowsQuery = rowsQuery.orderBy(
        sql`coalesce(${products.publishAt}, ${products.createdAt}) desc`,
        desc(products.createdAt),
        asc(products.id),
      );
  }

  const rows = await rowsQuery
    .limit(query.pageSize)
    .offset((query.page - 1) * query.pageSize);

  return { rows, total: Number(total) };
}

export async function listProductRowsByIds(ids: string[]): Promise<ProductListRow[]> {
  if (ids.length === 0) return [];
  return productListSelect()
    .where(and(inArray(products.id, ids), publishedProductsCondition()))
    .orderBy(sql`coalesce(${products.publishAt}, ${products.createdAt}) desc`);
}

export async function getProductImagesForList(
  productIds: string[],
): Promise<Map<string, { key: string; alt: string | null }>> {
  const map = new Map<string, { key: string; alt: string | null }>();
  if (productIds.length === 0) return map;

  const rows = await getDb()
    .select({
      productId: productImages.productId,
      key: mediaAssets.key,
      alt: sql<string | null>`coalesce(${productImages.altText}, ${mediaAssets.altText})`,
    })
    .from(productImages)
    .innerJoin(mediaAssets, eq(productImages.mediaId, mediaAssets.id))
    .where(inArray(productImages.productId, productIds))
    .orderBy(asc(productImages.sortOrder));

  for (const row of rows) {
    if (!map.has(row.productId)) {
      map.set(row.productId, { key: row.key, alt: row.alt });
    }
  }
  return map;
}

export async function getPrimaryCategoriesForList(
  productIds: string[],
): Promise<Map<string, { slug: string; name: string }>> {
  const map = new Map<string, { slug: string; name: string }>();
  if (productIds.length === 0) return map;

  const rows = await getDb()
    .select({
      productId: productCategories.productId,
      isPrimary: productCategories.isPrimary,
      slug: categories.slug,
      name: categories.name,
    })
    .from(productCategories)
    .innerJoin(categories, eq(productCategories.categoryId, categories.id))
    .where(
      and(
        inArray(productCategories.productId, productIds),
        eq(categories.status, "published"),
      ),
    )
    .orderBy(desc(productCategories.isPrimary), asc(categories.sortOrder));

  for (const row of rows) {
    if (!map.has(row.productId)) {
      map.set(row.productId, { slug: row.slug, name: row.name });
    }
  }
  return map;
}

export type CategoryRow = {
  id: string;
  parentId: string | null;
  slug: string;
  name: string;
  description: string | null;
  sortOrder: number;
  imageKey: string | null;
  updatedAt: Date;
};

function categorySelect() {
  return getDb()
    .select({
      id: categories.id,
      parentId: categories.parentId,
      slug: categories.slug,
      name: categories.name,
      description: categories.description,
      sortOrder: categories.sortOrder,
      imageKey: mediaAssets.key,
      updatedAt: categories.updatedAt,
    })
    .from(categories)
    .leftJoin(mediaAssets, eq(categories.imageId, mediaAssets.id));
}

export async function listPublishedCategories(): Promise<CategoryRow[]> {
  return categorySelect()
    .where(and(eq(categories.status, "published"), isNull(categories.deletedAt)))
    .orderBy(asc(categories.sortOrder), asc(categories.name));
}

export async function findPublishedCategoryBySlug(slug: string): Promise<CategoryRow | null> {
  const [row] = await categorySelect()
    .where(
      and(
        eq(categories.slug, slug),
        eq(categories.status, "published"),
        isNull(categories.deletedAt),
      ),
    )
    .limit(1);
  return row ?? null;
}

export type FilterAttributeRow = {
  id: string;
  code: string;
  name: string;
  sortOrder: number;
  options: { id: string; value: string }[];
};

export async function getCategoryFilterAttributes(
  categoryId: string,
): Promise<FilterAttributeRow[]> {
  return getFilterAttributesForCategories([categoryId]);
}

export async function getFilterAttributesForCategories(
  categoryIds: string[],
): Promise<FilterAttributeRow[]> {
  if (categoryIds.length === 0) return [];
  const db = getDb();
  const attrRows = await db
    .select({
      id: attributes.id,
      code: attributes.code,
      name: attributes.name,
      sortOrder: categoryAttributes.sortOrder,
    })
    .from(categoryAttributes)
    .innerJoin(attributes, eq(categoryAttributes.attributeId, attributes.id))
    .where(
      and(
        inArray(categoryAttributes.categoryId, categoryIds),
        eq(categoryAttributes.isFilterable, true),
        eq(attributes.type, "select"),
      ),
    )
    .orderBy(asc(categoryAttributes.sortOrder), asc(attributes.name));

  const uniqueAttrs = new Map<string, (typeof attrRows)[number]>();
  for (const attr of attrRows) {
    const existing = uniqueAttrs.get(attr.id);
    if (!existing || attr.sortOrder < existing.sortOrder) {
      uniqueAttrs.set(attr.id, attr);
    }
  }
  const sortedAttrs = [...uniqueAttrs.values()].sort(
    (a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name, "fa"),
  );
  if (sortedAttrs.length === 0) return [];

  const optionRows = await db
    .select({
      id: attributeOptions.id,
      attributeId: attributeOptions.attributeId,
      value: attributeOptions.value,
    })
    .from(attributeOptions)
    .where(
      inArray(
        attributeOptions.attributeId,
        sortedAttrs.map((a) => a.id),
      ),
    )
    .orderBy(asc(attributeOptions.sortOrder), asc(attributeOptions.value));

  const optionsByAttr = new Map<string, { id: string; value: string }[]>();
  for (const option of optionRows) {
    const list = optionsByAttr.get(option.attributeId) ?? [];
    list.push({ id: option.id, value: option.value });
    optionsByAttr.set(option.attributeId, list);
  }

  return sortedAttrs.map((attr) => ({
    ...attr,
    options: optionsByAttr.get(attr.id) ?? [],
  }));
}

export type BrandRow = {
  id: string;
  slug: string;
  name: string;
  logoKey: string | null;
  updatedAt: Date;
};

export async function findBrandBySlug(slug: string): Promise<BrandRow | null> {
  const [row] = await getDb()
    .select({
      id: brands.id,
      slug: brands.slug,
      name: brands.name,
      logoKey: mediaAssets.key,
      updatedAt: brands.updatedAt,
    })
    .from(brands)
    .leftJoin(mediaAssets, eq(brands.logoId, mediaAssets.id))
    .where(and(eq(brands.slug, slug), isNull(brands.deletedAt)))
    .limit(1);
  return row ?? null;
}

/** Published categories containing at least one published product of the brand. */
export async function getBrandCategories(
  brandId: string,
): Promise<{ id: string; slug: string; name: string }[]> {
  const rows = await getDb()
    .selectDistinct({
      id: categories.id,
      slug: categories.slug,
      name: categories.name,
      sortOrder: categories.sortOrder,
    })
    .from(categories)
    .innerJoin(productCategories, eq(productCategories.categoryId, categories.id))
    .innerJoin(
      products,
      and(
        eq(productCategories.productId, products.id),
        eq(products.brandId, brandId),
        publishedProductsCondition(),
      ),
    )
    .where(and(eq(categories.status, "published"), isNull(categories.deletedAt)))
    .orderBy(asc(categories.sortOrder), asc(categories.name));
  return rows.map(({ id, slug, name }) => ({ id, slug, name }));
}

export async function getBrandsInCategories(
  categoryIds: string[],
): Promise<{ id: string; slug: string; name: string }[]> {
  if (categoryIds.length === 0) return [];
  return getDb()
    .selectDistinct({ id: brands.id, slug: brands.slug, name: brands.name })
    .from(brands)
    .innerJoin(products, eq(products.brandId, brands.id))
    .where(
      and(
        publishedProductsCondition(),
        exists(
          getDb()
            .select({ one: sql`1` })
            .from(productCategories)
            .where(
              and(
                eq(productCategories.productId, products.id),
                inArray(productCategories.categoryId, categoryIds),
              ),
            ),
        ),
      ),
    )
    .orderBy(asc(brands.name));
}

export type CategoryBrandRow = {
  categoryId: string;
  brandId: string;
  brandSlug: string;
  brandName: string;
};

/** Brands available in every category, used to build the navigation menu. */
export async function listCategoryBrands(): Promise<CategoryBrandRow[]> {
  return getDb()
    .selectDistinct({
      categoryId: productCategories.categoryId,
      brandId: brands.id,
      brandSlug: brands.slug,
      brandName: brands.name,
    })
    .from(productCategories)
    .innerJoin(
      products,
      and(eq(productCategories.productId, products.id), publishedProductsCondition()),
    )
    .innerJoin(brands, eq(products.brandId, brands.id))
    .orderBy(asc(brands.name));
}

export async function findPublishedProductBySlug(slug: string) {
  const [row] = await getDb()
    .select({
      product: products,
      brandName: brands.name,
      brandSlug: brands.slug,
    })
    .from(products)
    .leftJoin(brands, eq(products.brandId, brands.id))
    .where(and(eq(products.slug, slug), publishedProductsCondition()))
    .limit(1);
  return row ?? null;
}

export async function getProductVariants(productId: string) {
  return getDb()
    .select({
      id: productVariants.id,
      sku: productVariants.sku,
      priceRial: productVariants.priceRial,
      compareAtRial: productVariants.compareAtRial,
      attributes: productVariants.attributes,
      imageKey: mediaAssets.key,
      onHand: inventory.onHand,
      reserved: inventory.reserved,
      lowStockThreshold: inventory.lowStockThreshold,
    })
    .from(productVariants)
    .leftJoin(inventory, eq(inventory.variantId, productVariants.id))
    .leftJoin(mediaAssets, eq(productVariants.imageId, mediaAssets.id))
    .where(eq(productVariants.productId, productId))
    .orderBy(desc(productVariants.isDefault), asc(productVariants.priceRial));
}

export async function getProductSpecs(productId: string) {
  return getDb()
    .select({
      attributeName: attributes.name,
      unit: attributes.unit,
      valueText: productAttributeValues.valueText,
      valueNumber: productAttributeValues.valueNumber,
      optionValue: attributeOptions.value,
    })
    .from(productAttributeValues)
    .innerJoin(attributes, eq(productAttributeValues.attributeId, attributes.id))
    .leftJoin(attributeOptions, eq(productAttributeValues.valueOptionId, attributeOptions.id))
    .where(
      and(
        eq(productAttributeValues.productId, productId),
        isNull(productAttributeValues.variantId),
      ),
    )
    .orderBy(asc(attributes.name));
}

export async function getProductImages(productId: string) {
  return getDb()
    .select({
      key: mediaAssets.key,
      alt: sql<string | null>`coalesce(${productImages.altText}, ${mediaAssets.altText})`,
    })
    .from(productImages)
    .innerJoin(mediaAssets, eq(productImages.mediaId, mediaAssets.id))
    .where(eq(productImages.productId, productId))
    .orderBy(asc(productImages.sortOrder));
}

export async function getProductCategories(productId: string) {
  return getDb()
    .select({
      slug: categories.slug,
      name: categories.name,
      isPrimary: productCategories.isPrimary,
    })
    .from(productCategories)
    .innerJoin(categories, eq(productCategories.categoryId, categories.id))
    .where(
      and(
        eq(productCategories.productId, productId),
        eq(categories.status, "published"),
        isNull(categories.deletedAt),
      ),
    )
    .orderBy(desc(productCategories.isPrimary), asc(categories.sortOrder));
}

export async function getProductFaqs(productId: string) {
  return getDb()
    .select({ question: productFaqs.question, answer: productFaqs.answer })
    .from(productFaqs)
    .where(eq(productFaqs.productId, productId))
    .orderBy(asc(productFaqs.sortOrder));
}

export async function getRelatedProductIds(productId: string): Promise<string[]> {
  const rows = await getDb()
    .select({ relatedId: productRelations.relatedId })
    .from(productRelations)
    .where(eq(productRelations.productId, productId));
  return rows.map((r) => r.relatedId);
}
