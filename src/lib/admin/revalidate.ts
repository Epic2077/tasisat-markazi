import { revalidatePath, revalidateTag } from "next/cache";

export function revalidateCatalog(): void {
  revalidateTag("catalog:products", "max");
  revalidateTag("catalog:categories", "max");
  revalidateTag("catalog:brands", "max");
  revalidateTag("catalog:search", "max");
  revalidatePath("/");
  revalidatePath("/products");
  revalidatePath("/products/[slug]", "page");
  revalidatePath("/categories/[slug]", "page");
  revalidatePath("/brands/[slug]", "page");
}

export function revalidateContent(): void {
  revalidateTag("content:homepage", "max");
  revalidateTag("content:pages", "max");
  revalidateTag("content:menus", "max");
  revalidateTag("content:blog", "max");
  revalidatePath("/");
  revalidatePath("/blog");
  revalidatePath("/blog/[slug]", "page");
  revalidatePath("/pages/[slug]", "page");
  revalidatePath("/sitemap.xml");
}

export function revalidateRedirects(): void {
  revalidateTag("seo:redirects", "max");
}
