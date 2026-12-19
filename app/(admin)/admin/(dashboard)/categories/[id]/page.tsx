import { notFound } from "next/navigation";
import { requireStaff } from "@/src/lib/admin/auth";
import {
  getCategoryAdminById,
  listAllCategories,
  listAttributesWithOptions,
  listMediaLibrary,
} from "@/src/repositories/admin";
import { deleteCategoryAction } from "@/app/(admin)/admin/actions";
import CategoryForm from "@/components/admin/CategoryForm";
import { AdminPageHeader, btnDanger, Notice } from "@/components/admin/ui";

export const metadata = { title: "ویرایش دسته‌بندی" };

export default async function EditCategoryPage(props: PageProps<"/admin/categories/[id]">) {
  await requireStaff("categories.manage");
  const { id } = await props.params;
  const [data, categories, attributes, media] = await Promise.all([
    getCategoryAdminById(id),
    listAllCategories(),
    listAttributesWithOptions(),
    listMediaLibrary(),
  ]);
  if (!data) notFound();
  const params = await props.searchParams;

  return (
    <div>
      <AdminPageHeader title={`ویرایش «${data.category.name}»`} />
      {params.saved === "1" && <Notice kind="success">دسته‌بندی ذخیره شد.</Notice>}
      {typeof params.error === "string" && <Notice kind="error">{params.error}</Notice>}
      <CategoryForm
        category={{
          id: data.category.id,
          name: data.category.name,
          slug: data.category.slug,
          description: data.category.description,
          parentId: data.category.parentId,
          status: data.category.status,
          sortOrder: data.category.sortOrder,
          imageId: data.category.imageId,
          assigned: data.assigned,
        }}
        categories={categories}
        attributes={attributes}
        media={media}
      />
      <form action={deleteCategoryAction} className="mt-6 border-t border-border/70 pt-5">
        <input type="hidden" name="id" value={data.category.id} />
        <button type="submit" className={btnDanger}>
          حذف دسته‌بندی
        </button>
      </form>
    </div>
  );
}
