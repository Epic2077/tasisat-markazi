import { requireStaff } from "@/src/lib/admin/auth";
import { listAllCategories, listAttributesWithOptions, listMediaLibrary } from "@/src/repositories/admin";
import CategoryForm from "@/components/admin/CategoryForm";
import { AdminPageHeader } from "@/components/admin/ui";

export const metadata = { title: "افزودن دسته‌بندی" };

export default async function NewCategoryPage() {
  await requireStaff("categories.manage");
  const [categories, attributes, media] = await Promise.all([
    listAllCategories(),
    listAttributesWithOptions(),
    listMediaLibrary(),
  ]);
  return (
    <div>
      <AdminPageHeader title="افزودن دسته‌بندی" />
      <CategoryForm category={null} categories={categories} attributes={attributes} media={media} />
    </div>
  );
}
