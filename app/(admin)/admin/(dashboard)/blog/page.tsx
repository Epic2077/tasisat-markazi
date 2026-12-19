import Link from "next/link";
import { Plus } from "lucide-react";
import { requireStaff } from "@/src/lib/admin/auth";
import { listAdminBlogCategories, listAdminPosts } from "@/src/repositories/admin";
import { deleteBlogPostAction, saveBlogCategoryAction } from "@/app/(admin)/admin/actions";
import {
  AdminPageHeader,
  btnDanger,
  btnPrimary,
  btnSecondary,
  cardClass,
  inputClass,
  Notice,
  StatusBadge,
} from "@/components/admin/ui";

export const metadata = { title: "مدیریت بلاگ" };

export default async function AdminBlogPage(props: PageProps<"/admin/blog">) {
  await requireStaff("blog.manage");
  const [posts, categories] = await Promise.all([
    listAdminPosts(),
    listAdminBlogCategories(),
  ]);
  const params = await props.searchParams;

  return (
    <div>
      <AdminPageHeader
        title="مجله و بلاگ"
        description="مدیریت مقالات، دسته‌بندی‌ها و زمان‌بندی انتشار"
        actions={
          <Link href="/admin/blog/new" className={btnPrimary}>
            <Plus className="size-4" />
            مقاله جدید
          </Link>
        }
      />
      {params.saved === "1" && <Notice kind="success">ذخیره شد.</Notice>}
      {params.deleted === "1" && <Notice kind="success">مقاله حذف شد.</Notice>}
      {typeof params.error === "string" && <Notice kind="error">{params.error}</Notice>}

      <div className={`${cardClass} mb-6 overflow-x-auto p-0`}>
        <table className="w-full min-w-[680px] text-sm">
          <thead className="border-b border-border/70 bg-muted/40 text-xs text-muted-foreground">
            <tr>
              <th className="px-4 py-3 text-right font-semibold">عنوان</th>
              <th className="px-4 py-3 text-right font-semibold">اسلاگ</th>
              <th className="px-4 py-3 text-right font-semibold">دسته</th>
              <th className="px-4 py-3 text-right font-semibold">وضعیت</th>
              <th className="px-4 py-3 text-left font-semibold">عملیات</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/60">
            {posts.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-10 text-center text-muted-foreground">
                  هنوز مقاله‌ای ثبت نشده است.
                </td>
              </tr>
            )}
            {posts.map((post) => (
              <tr key={post.id} className="hover:bg-muted/30">
                <td className="px-4 py-3 font-semibold">{post.title}</td>
                <td className="px-4 py-3 text-muted-foreground" dir="ltr">
                  /blog/{post.slug}
                </td>
                <td className="px-4 py-3 text-muted-foreground">{post.categoryName ?? "—"}</td>
                <td className="px-4 py-3">
                  <StatusBadge status={post.status} />
                </td>
                <td className="px-4 py-3">
                  <div className="flex justify-end gap-2">
                    <Link href={`/admin/blog/${post.id}`} className={btnSecondary}>
                      ویرایش
                    </Link>
                    <form action={deleteBlogPostAction}>
                      <input type="hidden" name="id" value={post.id} />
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

      <section className={cardClass}>
        <h2 className="mb-3 text-base font-bold">دسته‌بندی‌های بلاگ</h2>
        {categories.length > 0 && (
          <div className="mb-4 flex flex-wrap gap-2">
            {categories.map((category) => (
              <span
                key={category.id}
                className="rounded-full border border-border px-3 py-1 text-xs text-muted-foreground"
              >
                {category.name} <span dir="ltr">({category.slug})</span>
              </span>
            ))}
          </div>
        )}
        <form action={saveBlogCategoryAction} className="grid gap-3 md:grid-cols-12 md:items-end">
          <label className="space-y-1.5 md:col-span-3">
            <span className="text-xs font-semibold text-muted-foreground">نام دسته</span>
            <input name="name" required className={inputClass} />
          </label>
          <label className="space-y-1.5 md:col-span-3">
            <span className="text-xs font-semibold text-muted-foreground">اسلاگ</span>
            <input name="slug" required dir="ltr" className={inputClass} />
          </label>
          <label className="space-y-1.5 md:col-span-1">
            <span className="text-xs font-semibold text-muted-foreground">ترتیب</span>
            <input name="sortOrder" type="number" defaultValue={0} className={inputClass} />
          </label>
          <label className="space-y-1.5 md:col-span-3">
            <span className="text-xs font-semibold text-muted-foreground">توضیح</span>
            <input name="description" className={inputClass} />
          </label>
          <div className="md:col-span-2">
            <button type="submit" className={btnPrimary}>
              افزودن دسته
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
