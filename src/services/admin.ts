import "server-only";
import { and, eq, inArray } from "drizzle-orm";
import { getDb } from "@/src/db/client";
import {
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
  menuItems,
  menus,
  pageBlocks,
  pages,
  postTags,
  productAttributeValues,
  productCategories,
  productImages,
  productVariants,
  products,
  redirects,
  seoMeta,
} from "@/src/db/schema";
import { normalizePersian } from "@/src/lib/persian";
import { logActivity } from "@/src/lib/admin/audit";
import { requireActionStaff } from "@/src/lib/admin/auth";
import { verifyPassword } from "@/src/lib/admin/password";
import { createStaffSession, clearStaffSession } from "@/src/lib/admin/session";
import {
  revalidateCatalog,
  revalidateContent,
  revalidateRedirects,
} from "@/src/lib/admin/revalidate";
import { findStaffAuthByEmail } from "@/src/repositories/admin-auth";

export type PublishStatus = "draft" | "published" | "archived";

export function toSlug(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[\u200c\u200d]/g, "-")
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 120);
}

export async function loginStaff(email: string, password: string): Promise<boolean> {
  const row = await findStaffAuthByEmail(email);
  if (!row || !verifyPassword(password, row.passwordHash)) return false;
  await createStaffSession(row.id);
  await logActivity({
    staff: { id: row.id, fullName: row.fullName ?? row.email ?? "کاربر" },
    action: "auth.login",
    entityType: "staff",
    entityId: row.id,
    summary: "ورود به پنل مدیریت",
  });
  return true;
}

export async function logoutStaff(): Promise<void> {
  const staff = await requireActionStaff().catch(() => null);
  if (staff) {
    await logActivity({
      staff,
      action: "auth.logout",
      entityType: "staff",
      entityId: staff.id,
      summary: "خروج از پنل مدیریت",
    });
  }
  await clearStaffSession();
}

async function upsertSeoMeta(
  entityType: "product" | "category" | "brand" | "page" | "post",
  entityId: string,
  input: {
    title?: string | null;
    description?: string | null;
    canonical?: string | null;
    robots?: string | null;
  },
) {
  const values = {
    title: input.title?.trim() || null,
    description: input.description?.trim() || null,
    canonical: input.canonical?.trim() || null,
    robots: input.robots?.trim() || "index, follow",
    updatedAt: new Date(),
  };
  await getDb()
    .insert(seoMeta)
    .values({ entityType, entityId, ...values })
    .onConflictDoUpdate({
      target: [seoMeta.entityType, seoMeta.entityId],
      set: values,
    });
}

async function saveRevision(
  entityType: "product" | "page" | "post",
  entityId: string,
  snapshot: Record<string, unknown>,
  staffId: string,
) {
  await getDb().insert(contentRevisions).values({
    entityType,
    entityId,
    snapshot,
    createdBy: staffId,
  });
}

export type ProductSaveInput = {
  name: string;
  slug: string;
  sku: string;
  brandId: string | null;
  status: PublishStatus;
  publishAt: Date | null;
  shortDescription: string | null;
  longDescription: string | null;
  warrantyInfo: string | null;
  shippingInfo: string | null;
  priceRial: number | null;
  compareAtRial: number | null;
  stock: number;
  lowStockThreshold: number;
  categoryIds: string[];
  primaryCategoryId: string | null;
  mediaIds: string[];
  seo: {
    title?: string | null;
    description?: string | null;
    canonical?: string | null;
    robots?: string | null;
  };
};

export async function saveProduct(
  input: ProductSaveInput,
  id?: string,
): Promise<string> {
  const staff = await requireActionStaff("products.manage");
  const db = getDb();

  const slug = toSlug(input.slug || input.name);
  const sku = input.sku.trim();
  if (!input.name.trim() || !slug || !sku) throw new Error("نام، اسلاگ و کد کالا الزامی هستند.");

  const categoryIds = [...new Set(input.categoryIds.filter(Boolean))];
  const mediaIds = [...new Set(input.mediaIds.filter(Boolean))];
  const primaryCategoryId =
    input.primaryCategoryId && categoryIds.includes(input.primaryCategoryId)
      ? input.primaryCategoryId
      : (categoryIds[0] ?? null);

  const brandRow = input.brandId
    ? (await db.select().from(brands).where(eq(brands.id, input.brandId)).limit(1))[0]
    : null;
  const categoryNames =
    categoryIds.length > 0
      ? (
          await db
            .select({ name: categories.name })
            .from(categories)
            .where(inArray(categories.id, categoryIds))
        ).map((row) => row.name)
      : [];

  const searchText = normalizePersian(
    [input.name, brandRow?.name ?? "", ...categoryNames, input.shortDescription ?? "", input.longDescription ?? ""].join(" "),
  );

  const productValues = {
    slug,
    sku,
    name: input.name.trim(),
    brandId: input.brandId || null,
    status: input.status,
    publishAt: input.publishAt,
    shortDescription: input.shortDescription?.trim() || null,
    longDescription: input.longDescription?.trim() || null,
    searchText,
    warrantyInfo: input.warrantyInfo?.trim() || null,
    shippingInfo: input.shippingInfo?.trim() || null,
    updatedAt: new Date(),
  };

  let productId = id;
  let beforeSnapshot: Record<string, unknown> | null = null;

  if (id) {
    const existing = await db.select().from(products).where(eq(products.id, id)).limit(1);
    if (!existing[0]) throw new Error("محصول پیدا نشد.");
    beforeSnapshot = existing[0] as unknown as Record<string, unknown>;
    await saveRevision("product", id, beforeSnapshot, staff.id);
  }

  await db.transaction(async (tx) => {
    if (productId) {
      await tx.update(products).set(productValues).where(eq(products.id, productId));
    } else {
      const [inserted] = await tx
        .insert(products)
        .values({ ...productValues, createdAt: new Date() })
        .returning({ id: products.id });
      productId = inserted.id;
    }

    await tx.delete(productCategories).where(eq(productCategories.productId, productId));
    if (categoryIds.length > 0) {
      await tx.insert(productCategories).values(
        categoryIds.map((categoryId) => ({
          productId: productId!,
          categoryId,
          isPrimary: categoryId === primaryCategoryId,
        })),
      );
    }

    await tx.delete(productImages).where(eq(productImages.productId, productId));
    if (mediaIds.length > 0) {
      await tx.insert(productImages).values(
        mediaIds.map((mediaId, index) => ({
          productId: productId!,
          mediaId,
          sortOrder: index,
          altText: input.name.trim(),
        })),
      );
    }

    const [existingVariant] = await tx
      .select()
      .from(productVariants)
      .where(and(eq(productVariants.productId, productId!), eq(productVariants.isDefault, true)))
      .limit(1);

    if (input.priceRial !== null) {
      if (existingVariant) {
        await tx
          .update(productVariants)
          .set({
            priceRial: input.priceRial,
            compareAtRial: input.compareAtRial,
            updatedAt: new Date(),
          })
          .where(eq(productVariants.id, existingVariant.id));

        const [stockRow] = await tx
          .select()
          .from(inventory)
          .where(eq(inventory.variantId, existingVariant.id))
          .limit(1);
        const previousOnHand = stockRow?.onHand ?? 0;
        if (stockRow) {
          await tx
            .update(inventory)
            .set({
              onHand: input.stock,
              lowStockThreshold: input.lowStockThreshold,
              updatedAt: new Date(),
            })
            .where(eq(inventory.variantId, existingVariant.id));
        } else {
          await tx.insert(inventory).values({
            variantId: existingVariant.id,
            onHand: input.stock,
            reserved: 0,
            lowStockThreshold: input.lowStockThreshold,
          });
        }
        if (previousOnHand !== input.stock) {
          await tx.insert(inventoryMovements).values({
            variantId: existingVariant.id,
            delta: input.stock - previousOnHand,
            type: "adjustment",
            reason: "ویرایش موجودی از فرم محصول",
            operatorId: staff.id,
          });
        }
      } else {
        const [variant] = await tx
          .insert(productVariants)
          .values({
            productId: productId!,
            sku,
            priceRial: input.priceRial,
            compareAtRial: input.compareAtRial,
            attributes: {},
            isDefault: true,
          })
          .returning({ id: productVariants.id });
        await tx.insert(inventory).values({
          variantId: variant.id,
          onHand: input.stock,
          reserved: 0,
          lowStockThreshold: input.lowStockThreshold,
        });
      }
    } else if (existingVariant) {
      await tx.delete(productVariants).where(eq(productVariants.id, existingVariant.id));
    }
  });

  await upsertSeoMeta("product", productId!, input.seo);

  await logActivity({
    staff,
    action: id ? "product.update" : "product.create",
    entityType: "product",
    entityId: productId,
    summary: `ذخیره محصول «${input.name.trim()}»`,
    before: beforeSnapshot,
    after: { name: input.name.trim(), slug, sku, status: input.status, publishAt: input.publishAt },
  });

  revalidateCatalog();
  return productId!;
}

export async function deleteProduct(id: string): Promise<void> {
  const staff = await requireActionStaff("products.manage");
  const db = getDb();
  const [existing] = await db.select().from(products).where(eq(products.id, id)).limit(1);
  if (!existing) throw new Error("محصول پیدا نشد.");
  await db
    .update(products)
    .set({ deletedAt: new Date(), status: "archived", updatedAt: new Date() })
    .where(eq(products.id, id));
  await logActivity({
    staff,
    action: "product.delete",
    entityType: "product",
    entityId: id,
    summary: `حذف محصول «${existing.name}»`,
    before: existing as unknown as Record<string, unknown>,
  });
  revalidateCatalog();
}

export type CategorySaveInput = {
  name: string;
  slug: string;
  description: string | null;
  parentId: string | null;
  status: PublishStatus;
  sortOrder: number;
  imageId: string | null;
  attributes: { attributeId: string; isFilterable: boolean }[];
};

export async function saveCategory(input: CategorySaveInput, id?: string): Promise<string> {
  const staff = await requireActionStaff("categories.manage");
  const db = getDb();
  const slug = toSlug(input.slug || input.name);
  if (!input.name.trim() || !slug) throw new Error("نام و اسلاگ دسته‌بندی الزامی هستند.");
  if (input.parentId === id) throw new Error("دسته‌بندی نمی‌تواند والد خودش باشد.");

  const values = {
    name: input.name.trim(),
    slug,
    description: input.description?.trim() || null,
    parentId: input.parentId || null,
    status: input.status,
    sortOrder: input.sortOrder,
    imageId: input.imageId || null,
    updatedAt: new Date(),
  };

  let categoryId = id;
  if (id) {
    const [existing] = await db.select().from(categories).where(eq(categories.id, id)).limit(1);
    if (!existing) throw new Error("دسته‌بندی پیدا نشد.");
    await db.update(categories).set(values).where(eq(categories.id, id));
  } else {
    const [inserted] = await db
      .insert(categories)
      .values(values)
      .returning({ id: categories.id });
    categoryId = inserted.id;
  }

  await db.delete(categoryAttributes).where(eq(categoryAttributes.categoryId, categoryId!));
  if (input.attributes.length > 0) {
    await db.insert(categoryAttributes).values(
      input.attributes.map((item, index) => ({
        categoryId: categoryId!,
        attributeId: item.attributeId,
        isFilterable: item.isFilterable,
        sortOrder: index,
      })),
    );
  }

  await logActivity({
    staff,
    action: id ? "category.update" : "category.create",
    entityType: "category",
    entityId: categoryId,
    summary: `ذخیره دسته‌بندی «${values.name}»`,
    after: values,
  });
  revalidateCatalog();
  return categoryId!;
}

export async function deleteCategory(id: string): Promise<void> {
  const staff = await requireActionStaff("categories.manage");
  const db = getDb();
  const [existing] = await db.select().from(categories).where(eq(categories.id, id)).limit(1);
  if (!existing) throw new Error("دسته‌بندی پیدا نشد.");
  await db
    .update(categories)
    .set({ deletedAt: new Date(), status: "archived", updatedAt: new Date() })
    .where(eq(categories.id, id));
  await logActivity({
    staff,
    action: "category.delete",
    entityType: "category",
    entityId: id,
    summary: `حذف دسته‌بندی «${existing.name}»`,
    before: existing as unknown as Record<string, unknown>,
  });
  revalidateCatalog();
}

export async function saveBrand(
  input: { name: string; slug: string; logoId: string | null },
  id?: string,
): Promise<string> {
  const staff = await requireActionStaff("brands.manage");
  const db = getDb();
  const slug = toSlug(input.slug || input.name);
  if (!input.name.trim() || !slug) throw new Error("نام و اسلاگ برند الزامی هستند.");
  const values = {
    name: input.name.trim(),
    slug,
    logoId: input.logoId || null,
    updatedAt: new Date(),
  };
  let brandId = id;
  if (id) {
    await db.update(brands).set(values).where(eq(brands.id, id));
  } else {
    const [inserted] = await db.insert(brands).values(values).returning({ id: brands.id });
    brandId = inserted.id;
  }
  await logActivity({
    staff,
    action: id ? "brand.update" : "brand.create",
    entityType: "brand",
    entityId: brandId,
    summary: `ذخیره برند «${values.name}»`,
    after: values,
  });
  revalidateCatalog();
  return brandId!;
}

export async function deleteBrand(id: string): Promise<void> {
  const staff = await requireActionStaff("brands.manage");
  const db = getDb();
  const [existing] = await db.select().from(brands).where(eq(brands.id, id)).limit(1);
  if (!existing) throw new Error("برند پیدا نشد.");
  await db
    .update(brands)
    .set({ deletedAt: new Date(), updatedAt: new Date() })
    .where(eq(brands.id, id));
  await logActivity({
    staff,
    action: "brand.delete",
    entityType: "brand",
    entityId: id,
    summary: `حذف برند «${existing.name}»`,
    before: existing as unknown as Record<string, unknown>,
  });
  revalidateCatalog();
}

export async function saveAttribute(
  input: {
    code: string;
    name: string;
    type: "text" | "number" | "boolean" | "select";
    unit: string | null;
    options: string[];
  },
  id?: string,
): Promise<string> {
  const staff = await requireActionStaff("attributes.manage");
  const db = getDb();
  const code = toSlug(input.code || input.name).replace(/-/g, "_");
  if (!input.name.trim() || !code) throw new Error("نام و کد ویژگی الزامی هستند.");
  const values = {
    code,
    name: input.name.trim(),
    type: input.type,
    unit: input.unit?.trim() || null,
  };

  let attributeId = id;
  if (id) {
    await db.update(attributes).set(values).where(eq(attributes.id, id));
  } else {
    const [inserted] = await db.insert(attributes).values(values).returning({ id: attributes.id });
    attributeId = inserted.id;
  }

  const optionValues = [
    ...new Set(input.options.map((option) => option.trim()).filter(Boolean)),
  ];
  await db.delete(attributeOptions).where(eq(attributeOptions.attributeId, attributeId!));
  if (input.type === "select" && optionValues.length > 0) {
    await db.insert(attributeOptions).values(
      optionValues.map((value, index) => ({
        attributeId: attributeId!,
        value,
        sortOrder: index,
      })),
    );
  }

  await logActivity({
    staff,
    action: id ? "attribute.update" : "attribute.create",
    entityType: "attribute",
    entityId: attributeId,
    summary: `ذخیره ویژگی «${values.name}»`,
    after: values,
  });
  revalidateCatalog();
  return attributeId!;
}

export async function deleteAttribute(id: string): Promise<void> {
  const staff = await requireActionStaff("attributes.manage");
  const db = getDb();
  const [existing] = await db.select().from(attributes).where(eq(attributes.id, id)).limit(1);
  if (!existing) throw new Error("ویژگی پیدا نشد.");
  await db.delete(productAttributeValues).where(eq(productAttributeValues.attributeId, id));
  await db.delete(categoryAttributes).where(eq(categoryAttributes.attributeId, id));
  await db.delete(attributes).where(eq(attributes.id, id));
  await logActivity({
    staff,
    action: "attribute.delete",
    entityType: "attribute",
    entityId: id,
    summary: `حذف ویژگی «${existing.name}»`,
    before: existing as unknown as Record<string, unknown>,
  });
  revalidateCatalog();
}

export async function adjustInventory(input: {
  variantId: string;
  delta: number;
  type: "receipt" | "adjustment" | "return" | "correction";
  reason: string;
}): Promise<void> {
  const staff = await requireActionStaff("inventory.manage");
  const db = getDb();
  if (!Number.isInteger(input.delta) || input.delta === 0) {
    throw new Error("مقدار تغییر موجودی باید یک عدد صحیح غیرصفر باشد.");
  }
  await db.transaction(async (tx) => {
    const [row] = await tx
      .select()
      .from(inventory)
      .where(eq(inventory.variantId, input.variantId))
      .limit(1);
    if (!row) throw new Error("موجودی این تنوع ثبت نشده است.");
    const nextOnHand = row.onHand + input.delta;
    if (nextOnHand < 0) throw new Error("موجودی نمی‌تواند منفی شود.");
    await tx
      .update(inventory)
      .set({ onHand: nextOnHand, updatedAt: new Date() })
      .where(eq(inventory.variantId, input.variantId));
    await tx.insert(inventoryMovements).values({
      variantId: input.variantId,
      delta: input.delta,
      type: input.type,
      reason: input.reason.trim() || null,
      operatorId: staff.id,
    });
  });
  await logActivity({
    staff,
    action: "inventory.adjust",
    entityType: "inventory",
    entityId: input.variantId,
    summary: `تعدیل موجودی (${input.delta > 0 ? "+" : ""}${input.delta})`,
    after: { delta: input.delta, type: input.type, reason: input.reason },
  });
  revalidateCatalog();
}

export async function createMediaAsset(
  input: { key: string; mimeType: string; sizeBytes: number; altText: string | null },
): Promise<string> {
  const staff = await requireActionStaff("media.manage");
  const db = getDb();
  const key = input.key.trim();
  if (!key) throw new Error("آدرس یا کلید فایل الزامی است.");
  const [inserted] = await db
    .insert(mediaAssets)
    .values({
      key,
      mimeType: input.mimeType || "image/jpeg",
      sizeBytes: Math.max(0, Math.round(input.sizeBytes)),
      altText: input.altText?.trim() || null,
    })
    .returning({ id: mediaAssets.id });
  await logActivity({
    staff,
    action: "media.create",
    entityType: "media",
    entityId: inserted.id,
    summary: `افزودن فایل رسانه «${key}»`,
    after: input,
  });
  revalidateContent();
  return inserted.id;
}

export async function deleteMediaAsset(id: string): Promise<void> {
  const staff = await requireActionStaff("media.manage");
  const db = getDb();
  const [asset] = await db.select().from(mediaAssets).where(eq(mediaAssets.id, id)).limit(1);
  if (!asset) throw new Error("فایل رسانه پیدا نشد.");
  const usedImages = await db
    .select({ id: productImages.id })
    .from(productImages)
    .where(eq(productImages.mediaId, id))
    .limit(1);
  const usedPosts = await db
    .select({ id: blogPosts.id })
    .from(blogPosts)
    .where(eq(blogPosts.coverMediaId, id))
    .limit(1);
  if (usedImages.length > 0 || usedPosts.length > 0) {
    throw new Error("این فایل در محصول یا نوشته استفاده شده و قابل حذف نیست.");
  }
  await db.delete(mediaAssets).where(eq(mediaAssets.id, id));
  await logActivity({
    staff,
    action: "media.delete",
    entityType: "media",
    entityId: id,
    summary: `حذف فایل رسانه «${asset.key}»`,
    before: asset as unknown as Record<string, unknown>,
  });
  revalidateContent();
}

export type PageSaveInput = {
  title: string;
  slug: string;
  body: string | null;
  type: string;
  status: PublishStatus;
  publishAt: Date | null;
  seo: {
    title?: string | null;
    description?: string | null;
    canonical?: string | null;
    robots?: string | null;
  };
};

export async function savePage(input: PageSaveInput, id?: string): Promise<string> {
  const staff = await requireActionStaff("pages.manage");
  const db = getDb();
  const slug = toSlug(input.slug || input.title);
  if (!input.title.trim() || !slug) throw new Error("عنوان و اسلاگ صفحه الزامی هستند.");
  const values = {
    title: input.title.trim(),
    slug,
    body: input.body?.trim() || null,
    type: input.type.trim() || "custom",
    status: input.status,
    publishAt: input.publishAt,
    updatedAt: new Date(),
  };

  let pageId = id;
  if (id) {
    const [existing] = await db.select().from(pages).where(eq(pages.id, id)).limit(1);
    if (!existing) throw new Error("صفحه پیدا نشد.");
    await saveRevision("page", id, existing as unknown as Record<string, unknown>, staff.id);
    await db.update(pages).set(values).where(eq(pages.id, id));
  } else {
    const [inserted] = await db.insert(pages).values(values).returning({ id: pages.id });
    pageId = inserted.id;
  }

  await upsertSeoMeta("page", pageId!, input.seo);
  await logActivity({
    staff,
    action: id ? "page.update" : "page.create",
    entityType: "page",
    entityId: pageId,
    summary: `ذخیره صفحه «${values.title}»`,
    after: values,
  });
  revalidateContent();
  return pageId!;
}

export async function deletePage(id: string): Promise<void> {
  const staff = await requireActionStaff("pages.manage");
  const db = getDb();
  const [existing] = await db.select().from(pages).where(eq(pages.id, id)).limit(1);
  if (!existing) throw new Error("صفحه پیدا نشد.");
  await db.update(pages).set({ deletedAt: new Date(), updatedAt: new Date() }).where(eq(pages.id, id));
  await logActivity({
    staff,
    action: "page.delete",
    entityType: "page",
    entityId: id,
    summary: `حذف صفحه «${existing.title}»`,
    before: existing as unknown as Record<string, unknown>,
  });
  revalidateContent();
}

export async function saveHomepageBlock(
  input: {
    type: string;
    title: string | null;
    props: Record<string, unknown>;
    sortOrder: number;
    isActive: boolean;
  },
  id?: string,
): Promise<string> {
  const staff = await requireActionStaff("homepage.manage");
  const db = getDb();
  if (!input.type.trim()) throw new Error("نوع بلوک الزامی است.");
  const values = {
    placement: "homepage",
    type: input.type.trim(),
    title: input.title?.trim() || null,
    props: input.props,
    sortOrder: input.sortOrder,
    isActive: input.isActive,
    updatedAt: new Date(),
  };
  let blockId = id;
  if (id) {
    await db.update(pageBlocks).set(values).where(eq(pageBlocks.id, id));
  } else {
    const [inserted] = await db.insert(pageBlocks).values(values).returning({ id: pageBlocks.id });
    blockId = inserted.id;
  }
  await logActivity({
    staff,
    action: id ? "homepage.update" : "homepage.create",
    entityType: "homepage_block",
    entityId: blockId,
    summary: `ذخیره بلوک صفحه اصلی «${values.type}»`,
    after: values,
  });
  revalidateContent();
  return blockId!;
}

export async function deleteHomepageBlock(id: string): Promise<void> {
  const staff = await requireActionStaff("homepage.manage");
  const db = getDb();
  const [existing] = await db.select().from(pageBlocks).where(eq(pageBlocks.id, id)).limit(1);
  if (!existing) throw new Error("بلوک پیدا نشد.");
  await db.delete(pageBlocks).where(eq(pageBlocks.id, id));
  await logActivity({
    staff,
    action: "homepage.delete",
    entityType: "homepage_block",
    entityId: id,
    summary: `حذف بلوک صفحه اصلی «${existing.type}»`,
    before: existing as unknown as Record<string, unknown>,
  });
  revalidateContent();
}

export async function ensureMenu(key: string, name: string): Promise<string> {
  const db = getDb();
  const [existing] = await db.select().from(menus).where(eq(menus.key, key)).limit(1);
  if (existing) return existing.id;
  const [inserted] = await db.insert(menus).values({ key, name }).returning({ id: menus.id });
  return inserted.id;
}

export async function saveMenuItem(input: {
  menuId: string;
  label: string;
  href: string;
  sortOrder: number;
  isActive: boolean;
}): Promise<string> {
  const staff = await requireActionStaff("menus.manage");
  const db = getDb();
  if (!input.label.trim() || !input.href.trim()) throw new Error("عنوان و لینک آیتم منو الزامی هستند.");
  const [inserted] = await db
    .insert(menuItems)
    .values({
      menuId: input.menuId,
      label: input.label.trim(),
      href: input.href.trim(),
      sortOrder: input.sortOrder,
      isActive: input.isActive,
    })
    .returning({ id: menuItems.id });
  await db.update(menus).set({ updatedAt: new Date() }).where(eq(menus.id, input.menuId));
  await logActivity({
    staff,
    action: "menu_item.create",
    entityType: "menu_item",
    entityId: inserted.id,
    summary: `افزودن آیتم منو «${input.label.trim()}»`,
    after: input,
  });
  revalidateContent();
  return inserted.id;
}

export async function updateMenuItem(input: {
  id: string;
  label: string;
  href: string;
  sortOrder: number;
  isActive: boolean;
}): Promise<void> {
  const staff = await requireActionStaff("menus.manage");
  const db = getDb();
  if (!input.label.trim() || !input.href.trim()) throw new Error("عنوان و لینک آیتم منو الزامی هستند.");
  await db
    .update(menuItems)
    .set({
      label: input.label.trim(),
      href: input.href.trim(),
      sortOrder: input.sortOrder,
      isActive: input.isActive,
      updatedAt: new Date(),
    })
    .where(eq(menuItems.id, input.id));
  await logActivity({
    staff,
    action: "menu_item.update",
    entityType: "menu_item",
    entityId: input.id,
    summary: `ویرایش آیتم منو «${input.label.trim()}»`,
    after: input,
  });
  revalidateContent();
}

export async function deleteMenuItem(id: string): Promise<void> {
  const staff = await requireActionStaff("menus.manage");
  const db = getDb();
  const [existing] = await db.select().from(menuItems).where(eq(menuItems.id, id)).limit(1);
  if (!existing) throw new Error("آیتم منو پیدا نشد.");
  await db.delete(menuItems).where(eq(menuItems.id, id));
  await logActivity({
    staff,
    action: "menu_item.delete",
    entityType: "menu_item",
    entityId: id,
    summary: `حذف آیتم منو «${existing.label}»`,
    before: existing as unknown as Record<string, unknown>,
  });
  revalidateContent();
}

export async function saveBlogCategory(input: {
  name: string;
  slug: string;
  description: string | null;
  sortOrder: number;
}): Promise<string> {
  const staff = await requireActionStaff("blog.manage");
  const db = getDb();
  const slug = toSlug(input.slug || input.name);
  if (!input.name.trim() || !slug) throw new Error("نام و اسلاگ دسته بلاگ الزامی هستند.");
  const [inserted] = await db
    .insert(blogCategories)
    .values({
      name: input.name.trim(),
      slug,
      description: input.description?.trim() || null,
      sortOrder: input.sortOrder,
    })
    .returning({ id: blogCategories.id });
  await logActivity({
    staff,
    action: "blog_category.create",
    entityType: "blog_category",
    entityId: inserted.id,
    summary: `افزودن دسته بلاگ «${input.name.trim()}»`,
  });
  revalidateContent();
  return inserted.id;
}

export type PostSaveInput = {
  title: string;
  slug: string;
  excerpt: string | null;
  body: string | null;
  coverMediaId: string | null;
  categoryId: string | null;
  status: PublishStatus;
  publishAt: Date | null;
  tags: string[];
  seo: {
    title?: string | null;
    description?: string | null;
    canonical?: string | null;
    robots?: string | null;
  };
};

export async function saveBlogPost(input: PostSaveInput, id?: string): Promise<string> {
  const staff = await requireActionStaff("blog.manage");
  const db = getDb();
  const slug = toSlug(input.slug || input.title);
  if (!input.title.trim() || !slug) throw new Error("عنوان و اسلاگ نوشته الزامی هستند.");
  const values = {
    title: input.title.trim(),
    slug,
    excerpt: input.excerpt?.trim() || null,
    body: input.body?.trim() || null,
    coverMediaId: input.coverMediaId || null,
    categoryId: input.categoryId || null,
    authorId: staff.id,
    status: input.status,
    publishAt: input.publishAt,
    updatedAt: new Date(),
  };

  let postId = id;
  if (id) {
    const [existing] = await db.select().from(blogPosts).where(eq(blogPosts.id, id)).limit(1);
    if (!existing) throw new Error("نوشته پیدا نشد.");
    await saveRevision("post", id, existing as unknown as Record<string, unknown>, staff.id);
    await db.update(blogPosts).set(values).where(eq(blogPosts.id, id));
  } else {
    const [inserted] = await db.insert(blogPosts).values(values).returning({ id: blogPosts.id });
    postId = inserted.id;
  }

  await db.delete(postTags).where(eq(postTags.postId, postId!));
  for (const rawTag of input.tags) {
    const name = rawTag.trim();
    if (!name) continue;
    const slug = toSlug(name) || `tag-${Date.now()}`;
    const [existingTag] = await db.select().from(blogTags).where(eq(blogTags.slug, slug)).limit(1);
    const tagId =
      existingTag?.id ??
      (await db.insert(blogTags).values({ name, slug }).returning({ id: blogTags.id }))[0].id;
    await db.insert(postTags).values({ postId: postId!, tagId }).onConflictDoNothing();
  }

  await upsertSeoMeta("post", postId!, input.seo);
  await logActivity({
    staff,
    action: id ? "blog_post.update" : "blog_post.create",
    entityType: "blog_post",
    entityId: postId,
    summary: `ذخیره نوشته «${values.title}»`,
    after: values,
  });
  revalidateContent();
  return postId!;
}

export async function deleteBlogPost(id: string): Promise<void> {
  const staff = await requireActionStaff("blog.manage");
  const db = getDb();
  const [existing] = await db.select().from(blogPosts).where(eq(blogPosts.id, id)).limit(1);
  if (!existing) throw new Error("نوشته پیدا نشد.");
  await db
    .update(blogPosts)
    .set({ deletedAt: new Date(), updatedAt: new Date() })
    .where(eq(blogPosts.id, id));
  await logActivity({
    staff,
    action: "blog_post.delete",
    entityType: "blog_post",
    entityId: id,
    summary: `حذف نوشته «${existing.title}»`,
    before: existing as unknown as Record<string, unknown>,
  });
  revalidateContent();
}

export async function saveRedirect(
  input: {
    fromPath: string;
    toPath: string | null;
    status: "301" | "302" | "410";
    notes: string | null;
  },
  id?: string,
): Promise<void> {
  const staff = await requireActionStaff("redirects.manage");
  const db = getDb();
  const fromPath = input.fromPath.trim();
  if (!fromPath.startsWith("/")) throw new Error("مسیر مبدأ باید با / شروع شود.");
  if (input.status !== "410" && (!input.toPath || !input.toPath.trim().startsWith("/"))) {
    throw new Error("مسیر مقصد باید با / شروع شود.");
  }
  const values = {
    fromPath,
    toPath: input.status === "410" ? null : input.toPath?.trim() || null,
    status: input.status,
    notes: input.notes?.trim() || null,
  };
  if (id) {
    await db.update(redirects).set(values).where(eq(redirects.id, id));
  } else {
    await db.insert(redirects).values(values);
  }
  await logActivity({
    staff,
    action: id ? "redirect.update" : "redirect.create",
    entityType: "redirect",
    entityId: id ?? fromPath,
    summary: `ذخیره ریدایرکت ${fromPath}`,
    after: values,
  });
  revalidateRedirects();
}

export async function deleteRedirect(id: string): Promise<void> {
  const staff = await requireActionStaff("redirects.manage");
  const db = getDb();
  const [existing] = await db.select().from(redirects).where(eq(redirects.id, id)).limit(1);
  if (!existing) throw new Error("ریدایرکت پیدا نشد.");
  await db.delete(redirects).where(eq(redirects.id, id));
  await logActivity({
    staff,
    action: "redirect.delete",
    entityType: "redirect",
    entityId: id,
    summary: `حذف ریدایرکت ${existing.fromPath}`,
    before: existing as unknown as Record<string, unknown>,
  });
  revalidateRedirects();
}
