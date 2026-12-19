import { requireStaff } from "@/src/lib/admin/auth";
import { listAllCategories, listBrands, listMediaLibrary } from "@/src/repositories/admin";
import ProductForm from "@/components/admin/ProductForm";
import { AdminPageHeader } from "@/components/admin/ui";

export const metadata = { title: "افزودن محصول" };

export default async function NewProductPage() {
  await requireStaff("products.manage");
  const [brands, categories, media] = await Promise.all([
    listBrands(),
    listAllCategories(),
    listMediaLibrary(),
  ]);

  return (
    <div>
      <AdminPageHeader title="افزودن محصول" description="اطلاعات محصول جدید را وارد کنید" />
      <ProductForm product={null} brands={brands} categories={categories} media={media} />
    </div>
  );
}
