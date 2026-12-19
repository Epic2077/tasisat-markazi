import Link from "next/link";
import { Plus } from "lucide-react";
import { requireStaff } from "@/src/lib/admin/auth";
import { listAdminPages } from "@/src/repositories/admin";
import { deletePageAction } from "@/app/(admin)/admin/actions";
import {
  AdminPageHeader,
  btnDanger,
  btnPrimary,
  btnSecondary,
  cardClass,
  Notice,
  StatusBadge,
} from "@/components/admin/ui";

export const metadata = { title: "صفحات" };

export default async function AdminPagesPage(props: PageProps<"/admin/pages">) {
  await requireStaff("pages.manage");
  const pages = await listAdminPages();
  const params = await props.searchParams;

  return (
    <div>
      <AdminPageHeader
        title="صفحات"
        description="صفحات ثابت و فرود با امکان پیش‌نویس، انتشار و زمان‌بندی"
        actions={
          <Link href="/admin/pages/new" className={btnPrimary}>
            <Plus className="size-4" />
            صفحه جدید
          </Link>
        }
      />
      {params.saved === "1" && <Notice kind="success">صفحه ذخیره شد.</Notice>}
      {params.deleted === "1" && <Notice kind="success">صفحه حذف شد.</Notice>}
      {typeof params.error === "string" && <Notice kind="error">{params.error}</Notice>}

      <div className={`${cardClass} overflow-x-auto p-0`}>
        <table className="w-full min-w-[680px] text-sm">
          <thead className="border-b border-border/70 bg-muted/40 text-xs text-muted-foreground">
            <tr>
              <th className="px-4 py-3 text-right font-semibold">عنوان</th>
              <th className="px-4 py-3 text-right font-semibold">اسلاگ</th>
              <th className="px-4 py-3 text-right font-semibold">نوع</th>
              <th className="px-4 py-3 text-right font-semibold">وضعیت</th>
              <th className="px-4 py-3 text-left font-semibold">عملیات</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/60">
            {pages.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-10 text-center text-muted-foreground">
                  هنوز صفحه‌ای ساخته نشده است.
                </td>
              </tr>
            )}
            {pages.map((page) => (
              <tr key={page.id} className="hover:bg-muted/30">
                <td className="px-4 py-3 font-semibold">{page.title}</td>
                <td className="px-4 py-3 text-muted-foreground" dir="ltr">
                  /pages/{page.slug}
                </td>
                <td className="px-4 py-3 text-muted-foreground">{page.type}</td>
                <td className="px-4 py-3">
                  <StatusBadge status={page.status} />
                </td>
                <td className="px-4 py-3">
                  <div className="flex justify-end gap-2">
                    <Link href={`/admin/pages/${page.id}`} className={btnSecondary}>
                      ویرایش
                    </Link>
                    <form action={deletePageAction}>
                      <input type="hidden" name="id" value={page.id} />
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
