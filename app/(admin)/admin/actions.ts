"use server";

import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { redirect } from "next/navigation";
import type { Route } from "next";
import { tomanToRial } from "@/src/lib/money";
import {
  adjustInventory,
  createMediaAsset,
  deleteAttribute,
  deleteBlogPost,
  deleteBrand,
  deleteCategory,
  deleteHomepageBlock,
  deleteMediaAsset,
  deleteMenuItem,
  deletePage,
  deleteProduct,
  deleteRedirect,
  loginStaff,
  logoutStaff,
  saveAttribute,
  saveBlogCategory,
  saveBlogPost,
  saveBrand,
  saveCategory,
  saveHomepageBlock,
  saveMenuItem,
  savePage,
  saveProduct,
  saveRedirect,
  updateMenuItem,
  type PublishStatus,
} from "@/src/services/admin";

function str(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}

function nullable(formData: FormData, key: string): string | null {
  const value = str(formData, key);
  return value.length > 0 ? value : null;
}

function intValue(formData: FormData, key: string, fallback = 0): number {
  const raw = str(formData, key);
  if (!raw) return fallback;
  const value = Number(raw.replace(/[,٬\s]/g, ""));
  return Number.isFinite(value) ? Math.trunc(value) : fallback;
}

function bool(formData: FormData, key: string): boolean {
  const value = formData.get(key);
  return value === "on" || value === "1" || value === "true";
}

function dateValue(formData: FormData, key: string): Date | null {
  const raw = str(formData, key);
  if (!raw) return null;
  const date = new Date(raw);
  if (Number.isNaN(date.getTime())) throw new Error("تاریخ انتشار نامعتبر است.");
  return date;
}

function moneyTomanToRial(formData: FormData, key: string): number | null {
  const raw = str(formData, key);
  if (!raw) return null;
  const value = Number(raw.replace(/[,٬\s]/g, ""));
  if (!Number.isFinite(value) || value < 0) throw new Error("مبلغ واردشده نامعتبر است.");
  return tomanToRial(value);
}

function statusValue(formData: FormData, key = "status"): PublishStatus {
  const raw = str(formData, key);
  return raw === "published" || raw === "archived" || raw === "draft" ? raw : "draft";
}

function errorRedirect(target: string, error: unknown): never {
  const message = error instanceof Error ? error.message : "خطای نامشخص";
  const separator = target.includes("?") ? "&" : "?";
  redirect(`${target}${separator}error=${encodeURIComponent(message)}` as Route);
}

function seoFromForm(formData: FormData) {
  return {
    title: nullable(formData, "seoTitle"),
    description: nullable(formData, "seoDescription"),
    canonical: nullable(formData, "seoCanonical"),
    robots: nullable(formData, "seoRobots"),
  };
}

export async function loginAction(formData: FormData): Promise<void> {
  const email = str(formData, "email");
  const password = str(formData, "password");
  if (!email || !password) redirect("/admin/login?error=required");
  const ok = await loginStaff(email, password);
  if (!ok) redirect("/admin/login?error=invalid");
  redirect("/admin");
}

export async function logoutAction(): Promise<void> {
  await logoutStaff();
  redirect("/admin/login");
}

export async function saveProductAction(formData: FormData): Promise<void> {
  const id = nullable(formData, "id");
  const target = id ? `/admin/products/${id}` : "/admin/products/new";
  let savedId: string;
  try {
    savedId = await saveProduct(
      {
        name: str(formData, "name"),
        slug: str(formData, "slug"),
        sku: str(formData, "sku"),
        brandId: nullable(formData, "brandId"),
        status: statusValue(formData),
        publishAt: dateValue(formData, "publishAt"),
        shortDescription: nullable(formData, "shortDescription"),
        longDescription: nullable(formData, "longDescription"),
        warrantyInfo: nullable(formData, "warrantyInfo"),
        shippingInfo: nullable(formData, "shippingInfo"),
        priceRial: moneyTomanToRial(formData, "priceToman"),
        compareAtRial: moneyTomanToRial(formData, "compareAtToman"),
        stock: intValue(formData, "stock", 0),
        lowStockThreshold: intValue(formData, "lowStockThreshold", 3),
        categoryIds: formData.getAll("categoryIds").map(String).filter(Boolean),
        primaryCategoryId: nullable(formData, "primaryCategoryId"),
        mediaIds: formData.getAll("mediaIds").map(String).filter(Boolean),
        seo: seoFromForm(formData),
      },
      id ?? undefined,
    );
  } catch (error) {
    errorRedirect(target, error);
  }
  redirect(`/admin/products/${savedId}?saved=1`);
}

export async function deleteProductAction(formData: FormData): Promise<void> {
  const id = str(formData, "id");
  try {
    await deleteProduct(id);
  } catch (error) {
    errorRedirect("/admin/products", error);
  }
  redirect("/admin/products?deleted=1");
}

export async function saveCategoryAction(formData: FormData): Promise<void> {
  const id = nullable(formData, "id");
  const target = id ? `/admin/categories/${id}` : "/admin/categories/new";
  const attributes: { attributeId: string; isFilterable: boolean }[] = [];
  for (const key of formData.keys()) {
    if (key.startsWith("attr_") && bool(formData, key)) {
      attributes.push({
        attributeId: key.slice(5),
        isFilterable: bool(formData, `filter_${key.slice(5)}`),
      });
    }
  }
  let savedId: string;
  try {
    savedId = await saveCategory(
      {
        name: str(formData, "name"),
        slug: str(formData, "slug"),
        description: nullable(formData, "description"),
        parentId: nullable(formData, "parentId"),
        status: statusValue(formData),
        sortOrder: intValue(formData, "sortOrder", 0),
        imageId: nullable(formData, "imageId"),
        attributes,
      },
      id ?? undefined,
    );
  } catch (error) {
    errorRedirect(target, error);
  }
  redirect(`/admin/categories/${savedId}?saved=1`);
}

export async function deleteCategoryAction(formData: FormData): Promise<void> {
  try {
    await deleteCategory(str(formData, "id"));
  } catch (error) {
    errorRedirect("/admin/categories", error);
  }
  redirect("/admin/categories?deleted=1");
}

export async function saveBrandAction(formData: FormData): Promise<void> {
  const id = nullable(formData, "id");
  const target = id ? `/admin/brands/${id}` : "/admin/brands/new";
  try {
    await saveBrand(
      {
        name: str(formData, "name"),
        slug: str(formData, "slug"),
        logoId: nullable(formData, "logoId"),
      },
      id ?? undefined,
    );
  } catch (error) {
    errorRedirect(target, error);
  }
  redirect("/admin/brands?saved=1");
}

export async function deleteBrandAction(formData: FormData): Promise<void> {
  try {
    await deleteBrand(str(formData, "id"));
  } catch (error) {
    errorRedirect("/admin/brands", error);
  }
  redirect("/admin/brands?deleted=1");
}

export async function saveAttributeAction(formData: FormData): Promise<void> {
  const id = nullable(formData, "id");
  const target = id ? `/admin/attributes/${id}` : "/admin/attributes/new";
  const typeRaw = str(formData, "type");
  const type =
    typeRaw === "number" || typeRaw === "boolean" || typeRaw === "select" || typeRaw === "text"
      ? typeRaw
      : "text";
  const options = str(formData, "options")
    .split(/[\n,،]+/)
    .map((item) => item.trim())
    .filter(Boolean);
  try {
    await saveAttribute(
      {
        code: str(formData, "code"),
        name: str(formData, "name"),
        type,
        unit: nullable(formData, "unit"),
        options,
      },
      id ?? undefined,
    );
  } catch (error) {
    errorRedirect(target, error);
  }
  redirect("/admin/attributes?saved=1");
}

export async function deleteAttributeAction(formData: FormData): Promise<void> {
  try {
    await deleteAttribute(str(formData, "id"));
  } catch (error) {
    errorRedirect("/admin/attributes", error);
  }
  redirect("/admin/attributes?deleted=1");
}

export async function adjustInventoryAction(formData: FormData): Promise<void> {
  const typeRaw = str(formData, "type");
  const type =
    typeRaw === "receipt" || typeRaw === "return" || typeRaw === "correction"
      ? typeRaw
      : "adjustment";
  try {
    await adjustInventory({
      variantId: str(formData, "variantId"),
      delta: intValue(formData, "delta", 0),
      type,
      reason: str(formData, "reason"),
    });
  } catch (error) {
    errorRedirect("/admin/inventory", error);
  }
  redirect("/admin/inventory?adjusted=1");
}

export async function uploadMediaAction(formData: FormData): Promise<void> {
  try {
    const file = formData.get("file");
    const url = str(formData, "url");
    const altText = nullable(formData, "altText");

    if (file instanceof File && file.size > 0) {
      if (!file.type.startsWith("image/")) throw new Error("فقط فایل تصویری مجاز است.");
      if (file.size > 10 * 1024 * 1024) throw new Error("حجم فایل نباید بیشتر از ۱۰ مگابایت باشد.");
      const extFromName = file.name.includes(".") ? file.name.split(".").pop()!.toLowerCase() : "";
      const ext =
        extFromName && /^[a-z0-9]+$/.test(extFromName)
          ? extFromName
          : file.type === "image/png"
            ? "png"
            : file.type === "image/webp"
              ? "webp"
              : "jpg";
      const filename = `${randomUUID()}.${ext}`;
      const uploadDir = path.join(process.cwd(), "public", "uploads");
      await mkdir(uploadDir, { recursive: true });
      const bytes = Buffer.from(await file.arrayBuffer());
      await writeFile(path.join(uploadDir, filename), bytes);
      await createMediaAsset({
        key: `/uploads/${filename}`,
        mimeType: file.type || "image/jpeg",
        sizeBytes: bytes.byteLength,
        altText,
      });
    } else if (url) {
      const mimeType = url.toLowerCase().endsWith(".png")
        ? "image/png"
        : url.toLowerCase().endsWith(".webp")
          ? "image/webp"
          : "image/jpeg";
      await createMediaAsset({ key: url, mimeType, sizeBytes: 0, altText });
    } else {
      throw new Error("یک فایل انتخاب کنید یا آدرس تصویر وارد کنید.");
    }
  } catch (error) {
    errorRedirect("/admin/media", error);
  }
  redirect("/admin/media?saved=1");
}

export async function deleteMediaAction(formData: FormData): Promise<void> {
  try {
    await deleteMediaAsset(str(formData, "id"));
  } catch (error) {
    errorRedirect("/admin/media", error);
  }
  redirect("/admin/media?deleted=1");
}

export async function savePageAction(formData: FormData): Promise<void> {
  const id = nullable(formData, "id");
  const target = id ? `/admin/pages/${id}` : "/admin/pages/new";
  let savedId: string;
  try {
    savedId = await savePage(
      {
        title: str(formData, "title"),
        slug: str(formData, "slug"),
        body: nullable(formData, "body"),
        type: str(formData, "type") || "custom",
        status: statusValue(formData),
        publishAt: dateValue(formData, "publishAt"),
        seo: seoFromForm(formData),
      },
      id ?? undefined,
    );
  } catch (error) {
    errorRedirect(target, error);
  }
  redirect(`/admin/pages/${savedId}?saved=1`);
}

export async function deletePageAction(formData: FormData): Promise<void> {
  try {
    await deletePage(str(formData, "id"));
  } catch (error) {
    errorRedirect("/admin/pages", error);
  }
  redirect("/admin/pages?deleted=1");
}

export async function saveHomepageBlockAction(formData: FormData): Promise<void> {
  const id = nullable(formData, "id");
  try {
    const propsRaw = str(formData, "props") || "{}";
    let props: Record<string, unknown>;
    try {
      const parsed = JSON.parse(propsRaw) as unknown;
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
        throw new Error("props must be a JSON object");
      }
      props = parsed as Record<string, unknown>;
    } catch {
      throw new Error("ویژگی‌های بلوک (props) باید یک شیء JSON معتبر باشد.");
    }
    await saveHomepageBlock(
      {
        type: str(formData, "type"),
        title: nullable(formData, "title"),
        props,
        sortOrder: intValue(formData, "sortOrder", 0),
        isActive: bool(formData, "isActive"),
      },
      id ?? undefined,
    );
  } catch (error) {
    errorRedirect("/admin/homepage", error);
  }
  redirect("/admin/homepage?saved=1");
}

export async function deleteHomepageBlockAction(formData: FormData): Promise<void> {
  try {
    await deleteHomepageBlock(str(formData, "id"));
  } catch (error) {
    errorRedirect("/admin/homepage", error);
  }
  redirect("/admin/homepage?deleted=1");
}

export async function saveMenuItemAction(formData: FormData): Promise<void> {
  const id = nullable(formData, "id");
  try {
    if (id) {
      await updateMenuItem({
        id,
        label: str(formData, "label"),
        href: str(formData, "href"),
        sortOrder: intValue(formData, "sortOrder", 0),
        isActive: bool(formData, "isActive"),
      });
    } else {
      await saveMenuItem({
        menuId: str(formData, "menuId"),
        label: str(formData, "label"),
        href: str(formData, "href"),
        sortOrder: intValue(formData, "sortOrder", 0),
        isActive: bool(formData, "isActive"),
      });
    }
  } catch (error) {
    errorRedirect("/admin/menus", error);
  }
  redirect("/admin/menus?saved=1");
}

export async function deleteMenuItemAction(formData: FormData): Promise<void> {
  try {
    await deleteMenuItem(str(formData, "id"));
  } catch (error) {
    errorRedirect("/admin/menus", error);
  }
  redirect("/admin/menus?deleted=1");
}

export async function saveBlogCategoryAction(formData: FormData): Promise<void> {
  try {
    await saveBlogCategory({
      name: str(formData, "name"),
      slug: str(formData, "slug"),
      description: nullable(formData, "description"),
      sortOrder: intValue(formData, "sortOrder", 0),
    });
  } catch (error) {
    errorRedirect("/admin/blog", error);
  }
  redirect("/admin/blog?saved=1");
}

export async function saveBlogPostAction(formData: FormData): Promise<void> {
  const id = nullable(formData, "id");
  const target = id ? `/admin/blog/${id}` : "/admin/blog/new";
  const tags = str(formData, "tags")
    .split(/[\n,،]+/)
    .map((tag) => tag.trim())
    .filter(Boolean);
  let savedId: string;
  try {
    savedId = await saveBlogPost(
      {
        title: str(formData, "title"),
        slug: str(formData, "slug"),
        excerpt: nullable(formData, "excerpt"),
        body: nullable(formData, "body"),
        coverMediaId: nullable(formData, "coverMediaId"),
        categoryId: nullable(formData, "categoryId"),
        status: statusValue(formData),
        publishAt: dateValue(formData, "publishAt"),
        tags,
        seo: seoFromForm(formData),
      },
      id ?? undefined,
    );
  } catch (error) {
    errorRedirect(target, error);
  }
  redirect(`/admin/blog/${savedId}?saved=1`);
}

export async function deleteBlogPostAction(formData: FormData): Promise<void> {
  try {
    await deleteBlogPost(str(formData, "id"));
  } catch (error) {
    errorRedirect("/admin/blog", error);
  }
  redirect("/admin/blog?deleted=1");
}

export async function saveRedirectAction(formData: FormData): Promise<void> {
  const id = nullable(formData, "id");
  const statusRaw = str(formData, "status");
  const status = statusRaw === "302" || statusRaw === "410" ? statusRaw : "301";
  try {
    await saveRedirect(
      {
        fromPath: str(formData, "fromPath"),
        toPath: nullable(formData, "toPath"),
        status,
        notes: nullable(formData, "notes"),
      },
      id ?? undefined,
    );
  } catch (error) {
    errorRedirect("/admin/redirects", error);
  }
  redirect("/admin/redirects?saved=1");
}

export async function deleteRedirectAction(formData: FormData): Promise<void> {
  try {
    await deleteRedirect(str(formData, "id"));
  } catch (error) {
    errorRedirect("/admin/redirects", error);
  }
  redirect("/admin/redirects?deleted=1");
}
