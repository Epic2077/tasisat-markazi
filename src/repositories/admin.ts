import "server-only";
import { and, asc, count, desc, eq, ilike, isNull, or, sql } from "drizzle-orm";
import { getDb } from "@/src/db/client";
import { getProductImagesForList } from "@/src/repositories/catalog";
import {
  activityLogs,
  attributeOptions,
  attributes,
  blogCategories,
  blogPosts,
  blogTags,
  brands,
  categories,
  categoryAttributes,
  contentRevisions,
  inventory,
  inventoryMovements,
  mediaAssets,
  pages,
  permissions,
  postTags,
  productCategories,
  productImages,
  productVariants,
  products,
  profiles,
  redirects,
  rolePermissions,
  roles,
  searchQueries,
  seoMeta,
  staffRoles,
} from "@/src/db/schema";

export async function getSeoMetaForEntity(entityType: string, entityId: string) {
  const [row] = await getDb()
    .select()
    .from(seoMeta)
    .where(
      and(
        eq(seoMeta.entityType, entityType as "product" | "category" | "brand" | "page" | "post"),
        eq(seoMeta.entityId, entityId),
      ),
    )
    .limit(1);
  return row ?? null;
}

export async function getDashboardStats() {
  const db = getDb();
  const now = new Date();
  const [
    productStats,
    categoryCount,
    brandCount,
    pageCount,
    postCount,
    mediaCount,
    variantStats,
    searchMissCount,
    recentActivity,
  ] = await Promise.all([
    db
      .select({
        total: count(),
        published: sql<number>`count(*) filter (where ${products.status} = 'published' and ${products.deletedAt} is null)::int`,
        drafts: sql<number>`count(*) filter (where ${products.status} = 'draft')::int`,
      })
      .from(products)
      .where(isNull(products.deletedAt)),
    db.select({ total: count() }).from(categories).where(isNull(categories.deletedAt)),
    db.select({ total: count() }).from(brands).where(isNull(brands.deletedAt)),
    db.select({ total: count() }).from(pages).where(isNull(pages.deletedAt)),
    db.select({ total: count() }).from(blogPosts).where(isNull(blogPosts.deletedAt)),
    db.select({ total: count() }).from(mediaAssets),
    db
      .select({
        variants: count(),
        lowStock: sql<number>`count(*) filter (where (${inventory.onHand} - ${inventory.reserved}) > 0 and (${inventory.onHand} - ${inventory.reserved}) <= ${inventory.lowStockThreshold})::int`,
        outOfStock: sql<number>`count(*) filter (where (${inventory.onHand} - ${inventory.reserved}) <= 0)::int`,
      })
      .from(inventory)
      .innerJoin(productVariants, eq(productVariants.id, inventory.variantId))
      .innerJoin(products, eq(products.id, productVariants.productId))
      .where(and(eq(products.status, "published"), isNull(products.deletedAt))),
    db
      .select({ total: count() })
      .from(searchQueries)
      .where(eq(searchQueries.resultsCount, 0)),
    db
      .select()
      .from(activityLogs)
      .orderBy(desc(activityLogs.createdAt))
      .limit(8),
  ]);

  return {
    products: productStats[0] ?? { total: 0, published: 0, drafts: 0 },
    categories: Number(categoryCount[0]?.total ?? 0),
    brands: Number(brandCount[0]?.total ?? 0),
    pages: Number(pageCount[0]?.total ?? 0),
    posts: Number(postCount[0]?.total ?? 0),
    media: Number(mediaCount[0]?.total ?? 0),
    variants: variantStats[0] ?? { variants: 0, lowStock: 0, outOfStock: 0 },
    searchMisses: Number(searchMissCount[0]?.total ?? 0),
    recentActivity,
    generatedAt: now,
  };
}

export async function listAdminProducts(input: {
  q?: string;
  status?: string;
  page: number;
  pageSize: number;
}) {
  const db = getDb();
  const conditions = [isNull(products.deletedAt)];
  if (input.q) {
    const term = `%${input.q.replace(/[%_]/g, "\\$&")}%`;
    conditions.push(or(ilike(products.name, term), ilike(products.slug, term), ilike(products.sku, term))!);
  }
  if (input.status === "draft" || input.status === "published" || input.status === "archived") {
    conditions.push(eq(products.status, input.status));
  }
  const where = and(...conditions);

  const [{ total }] = await db
    .select({ total: count() })
    .from(products)
    .where(where);

  const rows = await db
    .select({
      id: products.id,
      name: products.name,
      slug: products.slug,
      sku: products.sku,
      status: products.status,
      publishAt: products.publishAt,
      updatedAt: products.updatedAt,
      brandName: brands.name,
      priceRial: productVariants.priceRial,
      onHand: inventory.onHand,
      reserved: inventory.reserved,
    })
    .from(products)
    .leftJoin(brands, eq(products.brandId, brands.id))
    .leftJoin(
      productVariants,
      and(eq(productVariants.productId, products.id), eq(productVariants.isDefault, true)),
    )
    .leftJoin(inventory, eq(inventory.variantId, productVariants.id))
    .where(where)
    .orderBy(desc(products.updatedAt))
    .limit(input.pageSize)
    .offset((input.page - 1) * input.pageSize);

  const images = await getProductImagesForList(rows.map((row) => row.id));

  return {
    rows: rows.map((row) => {
      const image = images.get(row.id);
      return {
        ...row,
        imageKey: image?.key ?? null,
        imageAlt: image?.alt ?? row.name,
      };
    }),
    total: Number(total),
  };
}

export async function getAdminProductById(id: string) {
  const db = getDb();
  const [product] = await db.select().from(products).where(eq(products.id, id)).limit(1);
  if (!product) return null;
  const [variant] = await db
    .select({
      id: productVariants.id,
      sku: productVariants.sku,
      priceRial: productVariants.priceRial,
      compareAtRial: productVariants.compareAtRial,
      onHand: inventory.onHand,
      reserved: inventory.reserved,
      lowStockThreshold: inventory.lowStockThreshold,
    })
    .from(productVariants)
    .leftJoin(inventory, eq(inventory.variantId, productVariants.id))
    .where(and(eq(productVariants.productId, id), eq(productVariants.isDefault, true)))
    .limit(1);
  const categoryLinks = await db
    .select({ categoryId: productCategories.categoryId, isPrimary: productCategories.isPrimary })
    .from(productCategories)
    .where(eq(productCategories.productId, id));
  const images = await db
    .select({ mediaId: productImages.mediaId })
    .from(productImages)
    .where(eq(productImages.productId, id))
    .orderBy(asc(productImages.sortOrder));
  return { product, variant: variant ?? null, categoryLinks, imageMediaIds: images.map((i) => i.mediaId) };
}

export async function listBrands() {
  return getDb().select().from(brands).where(isNull(brands.deletedAt)).orderBy(asc(brands.name));
}

export async function listAllCategories() {
  return getDb()
    .select()
    .from(categories)
    .where(isNull(categories.deletedAt))
    .orderBy(asc(categories.sortOrder), asc(categories.name));
}

export async function getCategoryAdminById(id: string) {
  const db = getDb();
  const [category] = await db.select().from(categories).where(eq(categories.id, id)).limit(1);
  if (!category) return null;
  const assigned = await db
    .select({
      attributeId: categoryAttributes.attributeId,
      isFilterable: categoryAttributes.isFilterable,
    })
    .from(categoryAttributes)
    .where(eq(categoryAttributes.categoryId, id));
  return { category, assigned };
}

export async function listAttributesWithOptions() {
  const db = getDb();
  const attrs = await db.select().from(attributes).orderBy(asc(attributes.name));
  const options = await db
    .select()
    .from(attributeOptions)
    .orderBy(asc(attributeOptions.sortOrder), asc(attributeOptions.value));
  return attrs.map((attribute) => ({
    ...attribute,
    options: options.filter((option) => option.attributeId === attribute.id),
  }));
}

export async function listMediaLibrary() {
  return getDb()
    .select()
    .from(mediaAssets)
    .orderBy(desc(mediaAssets.createdAt));
}

export async function listInventoryVariants(input: { q?: string; page: number; pageSize: number }) {
  const db = getDb();
  const conditions = [isNull(products.deletedAt)];
  if (input.q) {
    const term = `%${input.q.replace(/[%_]/g, "\\$&")}%`;
    conditions.push(
      or(
        ilike(products.name, term),
        ilike(productVariants.sku, term),
        ilike(products.sku, term),
      )!,
    );
  }
  const where = and(...conditions);
  const [{ total }] = await db
    .select({ total: count() })
    .from(productVariants)
    .innerJoin(products, eq(products.id, productVariants.productId))
    .where(where);
  const rows = await db
    .select({
      variantId: productVariants.id,
      productId: products.id,
      productName: products.name,
      productSlug: products.slug,
      variantSku: productVariants.sku,
      priceRial: productVariants.priceRial,
      isDefault: productVariants.isDefault,
      onHand: inventory.onHand,
      reserved: inventory.reserved,
      lowStockThreshold: inventory.lowStockThreshold,
    })
    .from(productVariants)
    .innerJoin(products, eq(products.id, productVariants.productId))
    .leftJoin(inventory, eq(inventory.variantId, productVariants.id))
    .where(where)
    .orderBy(asc(products.name), asc(productVariants.sku))
    .limit(input.pageSize)
    .offset((input.page - 1) * input.pageSize);
  return { rows, total: Number(total) };
}

export async function listInventoryMovements(limit = 60) {
  return getDb()
    .select({
      id: inventoryMovements.id,
      delta: inventoryMovements.delta,
      type: inventoryMovements.type,
      reason: inventoryMovements.reason,
      createdAt: inventoryMovements.createdAt,
      variantSku: productVariants.sku,
      productName: products.name,
      operatorName: profiles.fullName,
    })
    .from(inventoryMovements)
    .innerJoin(productVariants, eq(productVariants.id, inventoryMovements.variantId))
    .innerJoin(products, eq(products.id, productVariants.productId))
    .leftJoin(profiles, eq(profiles.id, inventoryMovements.operatorId))
    .orderBy(desc(inventoryMovements.createdAt))
    .limit(limit);
}

export async function listAdminPages() {
  return getDb()
    .select()
    .from(pages)
    .where(isNull(pages.deletedAt))
    .orderBy(desc(pages.updatedAt));
}

export async function getAdminPageById(id: string) {
  const [row] = await getDb().select().from(pages).where(eq(pages.id, id)).limit(1);
  return row ?? null;
}

export async function listAdminPosts() {
  return getDb()
    .select({
      id: blogPosts.id,
      title: blogPosts.title,
      slug: blogPosts.slug,
      status: blogPosts.status,
      publishAt: blogPosts.publishAt,
      updatedAt: blogPosts.updatedAt,
      categoryName: blogCategories.name,
    })
    .from(blogPosts)
    .leftJoin(blogCategories, eq(blogPosts.categoryId, blogCategories.id))
    .where(isNull(blogPosts.deletedAt))
    .orderBy(desc(blogPosts.updatedAt));
}

export async function getAdminPostById(id: string) {
  const db = getDb();
  const [post] = await db.select().from(blogPosts).where(eq(blogPosts.id, id)).limit(1);
  if (!post) return null;
  const tags = await db
    .select({ tagId: postTags.tagId, name: blogTags.name })
    .from(postTags)
    .innerJoin(blogTags, eq(postTags.tagId, blogTags.id))
    .where(eq(postTags.postId, id));
  return { post, tags };
}

export async function listAdminBlogCategories() {
  return getDb().select().from(blogCategories).orderBy(asc(blogCategories.sortOrder), asc(blogCategories.name));
}

export async function listBlogTags() {
  return getDb().select().from(blogTags).orderBy(asc(blogTags.name));
}

export async function listActivityLogs(input: { page: number; pageSize: number; entityType?: string }) {
  const db = getDb();
  const conditions = input.entityType ? [eq(activityLogs.entityType, input.entityType)] : [];
  const where = conditions.length > 0 ? and(...conditions) : undefined;
  const [{ total }] = await db.select({ total: count() }).from(activityLogs).where(where);
  const rows = await db
    .select()
    .from(activityLogs)
    .where(where)
    .orderBy(desc(activityLogs.createdAt))
    .limit(input.pageSize)
    .offset((input.page - 1) * input.pageSize);
  return { rows, total: Number(total) };
}

export async function listRevisions(entityType: string, entityId: string) {
  return getDb()
    .select()
    .from(contentRevisions)
    .where(and(eq(contentRevisions.entityType, entityType), eq(contentRevisions.entityId, entityId)))
    .orderBy(desc(contentRevisions.createdAt))
    .limit(20);
}

export async function getRevisionById(id: string) {
  const [row] = await getDb()
    .select()
    .from(contentRevisions)
    .where(eq(contentRevisions.id, id))
    .limit(1);
  return row ?? null;
}

export async function listAdminRedirects() {
  return getDb().select().from(redirects).orderBy(asc(redirects.fromPath));
}

export async function listStaffWithRoles() {
  const db = getDb();
  const staff = await db
    .select({
      id: profiles.id,
      fullName: profiles.fullName,
      email: profiles.email,
      phone: profiles.phone,
      createdAt: profiles.createdAt,
    })
    .from(profiles)
    .where(eq(profiles.type, "staff"))
    .orderBy(asc(profiles.createdAt));
  const roleRows = await db
    .select({ profileId: staffRoles.profileId, roleName: roles.name, roleCode: roles.code })
    .from(staffRoles)
    .innerJoin(roles, eq(staffRoles.roleId, roles.id));
  return staff.map((member) => ({
    ...member,
    roles: roleRows.filter((row) => row.profileId === member.id),
  }));
}

export async function listRolesWithPermissions() {
  const db = getDb();
  const allRoles = await db.select().from(roles).orderBy(asc(roles.code));
  const rolePerms = await db
    .select({
      roleId: roles.id,
      permissionCode: permissions.code,
    })
    .from(roles)
    .leftJoin(rolePermissions, eq(rolePermissions.roleId, roles.id))
    .leftJoin(permissions, eq(permissions.id, rolePermissions.permissionId));
  return allRoles.map((role) => ({
    ...role,
    permissions: rolePerms
      .filter((row) => row.roleId === role.id && row.permissionCode)
      .map((row) => row.permissionCode as string),
  }));
}
