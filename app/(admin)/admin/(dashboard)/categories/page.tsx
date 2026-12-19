import Link from "next/link";
import { Plus } from "lucide-react";
import { requireStaff } from "@/src/lib/admin/auth";
import { listAllCategories } from "@/src/repositories/admin";
import { deleteCategoryAction } from "@/app/(admin)/admin/actions";
import {
  AdminPageHeader,
  btnDanger,
  btnPrimary,
  btnSecondary,
  cardClass,
  Notice,
  StatusBadge,
} from "@/components/admin/ui";

export const metadata = { title: "دسته‌بندی‌ها" };

export default async function AdminCategoriesPage(props: PageProps<"/admin/categories">) {
  await requireStaff("categories.manage");
  const categories = await listAllCategories();
  const params = await props.searchParams;
  const byId = new Map(categories.map((category) => [category.id, category]));

  const depthOf = (id: string) => {
    let depth = 0;
    let current = byId.get(id);
    const seen = new Set<string>();
    while (current?.parentId && !seen.has(current.parentId)) {
      seen.add(current.parentId);
      depth += 1;
      current = byId.get(current.parentId);
    }
    return depth;
  };

  return (
    <div>
      <AdminPageHeader
        title="دسته‌بندی‌ها"
        description="مدیریت ساختار درختی، وضعیت انتشار و فیلترهای دسته‌بندی‌ها"
        actions={
          <Link href="/admin/categories/new" className={btnPrimary}>
            <Plus className="size-4" />
            دسته‌بندی جدید
          </Link>
        }
      />
      {params.saved === "1" && <Notice kind="success">دسته‌بندی ذخیره شد.</Notice>}
      {params.deleted === "1" && <Notice kind="success">دسته‌بندی حذف شد.</Notice>}
      {typeof params.error === "string" && <Notice kind="error">{params.error}</Notice>}

      <div className={`${cardClass} overflow-x-auto p-0`}>
        <table className="w-full min-w-[720px] text-sm">
          <thead className="border-b border-border/70 bg-muted/40 text-xs text-muted-foreground">
            <tr>
              <th className="px-4 py-3 text-right font-semibold">نام</th>
              <th className="px-4 py-3 text-right font-semibold">اسلاگ</th>
              <th className="px-4 py-3 text-right font-semibold">والد</th>
              <th className="px-4 py-3 text-right font-semibold">ترتیب</th>
              <th className="px-4 py-3 text-right font-semibold">وضعیت</th>
              <th className="px-4 py-3 text-left font-semibold">عملیات</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/60">
            {categories.map((category) => (
              <tr key={category.id} className="hover:bg-muted/30">
                <td className="px-4 py-3 font-semibold" style={{ paddingInlineStart: `${16 + depthOf(category.id) * 18}px` }}>
                  {category.name}
                </td>
                <td className="px-4 py-3 text-muted-foreground" dir="ltr">
                  {category.slug}
                </td>
                <td className="px-4 py-3 text-muted-foreground">
                  {category.parentId ? (byId.get(category.parentId)?.name ?? "—") : "ریشه"}
                </td>
                <td className="px-4 py-3">{category.sortOrder}</td>
                <td className="px-4 py-3">
                  <StatusBadge status={category.status} />
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center justify-end gap-2">
                    <Link href={`/admin/categories/${category.id}`} className={btnSecondary}>
                      ویرایش
                    </Link>
                    <form action={deleteCategoryAction}>
                      <input type="hidden" name="id" value={category.id} />
                      <button type="submit" className={btnDanger}>
                        حذف
                      </button>
                    </form>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
