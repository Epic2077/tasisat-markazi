import Link from "next/link";
import { notFound } from "next/navigation";
import { requireStaff } from "@/src/lib/admin/auth";
import {
  getAdminProductById,
  getSeoMetaForEntity,
  listAllCategories,
  listBrands,
  listMediaLibrary,
} from "@/src/repositories/admin";
import { deleteProductAction } from "@/app/(admin)/admin/actions";
import ProductForm from "@/components/admin/ProductForm";
import {
  AdminPageHeader,
  btnDanger,
  btnSecondary,
  Notice,
} from "@/components/admin/ui";
import { toDatetimeLocalValue } from "@/components/admin/ui";

export const metadata = { title: "ویرایش محصول" };

export default async function EditProductPage(props: PageProps<"/admin/products/[id]">) {
  await requireStaff("products.manage");
  const { id } = await props.params;
  const [data, brands, categories, media, seo] = await Promise.all([
    getAdminProductById(id),
    listBrands(),
    listAllCategories(),
    listMediaLibrary(),
    getSeoMetaForEntity("product", id),
  ]);
  if (!data) notFound();
  const params = await props.searchParams;

  const primary = data.categoryLinks.find((link) => link.isPrimary)?.categoryId ?? null;

  return (
    <div>
      <AdminPageHeader
        title={`ویرایش «${data.product.name}»`}
        description={`آخرین بروزرسانی: ${toDatetimeLocalValue(data.product.updatedAt).replace("T", " ")}`}
        actions={
          <Link href={`/products/${data.product.slug}`} target="_blank" className={btnSecondary}>
            مشاهده در فروشگاه
          </Link>
        }
      />

      {params.saved === "1" && <Notice kind="success">تغییرات ذخیره شد.</Notice>}
      {typeof params.error === "string" && <Notice kind="error">{params.error}</Notice>}

      <ProductForm
        product={{
          id: data.product.id,
          name: data.product.name,
          slug: data.product.slug,
          sku: data.product.sku,
          brandId: data.product.brandId,
          status: data.product.status,
          publishAt: data.product.publishAt,
          shortDescription: data.product.shortDescription,
          longDescription: data.product.longDescription,
          warrantyInfo: data.product.warrantyInfo,
          shippingInfo: data.product.shippingInfo,
          priceRial: data.variant?.priceRial ?? null,
          compareAtRial: data.variant?.compareAtRial ?? null,
          stock: data.variant?.onHand ?? 0,
          lowStockThreshold: data.variant?.lowStockThreshold ?? 3,
          categoryIds: data.categoryLinks.map((link) => link.categoryId),
          primaryCategoryId: primary,
          mediaIds: data.imageMediaIds,
          seo: seo
            ? {
                title: seo.title,
                description: seo.description,
                canonical: seo.canonical,
                robots: seo.robots,
              }
            : null,
        }}
        brands={brands}
        categories={categories}
        media={media}
      />

      <form action={deleteProductAction} className="mt-6 border-t border-border/70 pt-5">
        <input type="hidden" name="id" value={data.product.id} />
        <button type="submit" className={btnDanger}>
          حذف محصول
        </button>
      </form>
    </div>
  );
}
