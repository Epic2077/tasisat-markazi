import Link from "next/link";
import { savePageAction } from "@/app/(admin)/admin/actions";
import {
  btnPrimary,
  btnSecondary,
  cardClass,
  inputClass,
  selectClass,
  textareaClass,
  toDatetimeLocalValue,
} from "./ui";

export default function PageForm({
  page,
}: {
  page: {
    id: string;
    title: string;
    slug: string;
    body: string | null;
    type: string;
    status: string;
    publishAt: Date | null;
    seo: {
      title: string | null;
      description: string | null;
      canonical: string | null;
      robots: string;
    } | null;
  } | null;
}) {
  return (
    <form action={savePageAction} className="space-y-5">
      {page && <input type="hidden" name="id" value={page.id} />}

      <section className={cardClass}>
        <div className="grid gap-4 md:grid-cols-2">
          <label className="space-y-1.5">
            <span className="text-sm font-semibold">عنوان صفحه *</span>
            <input name="title" required defaultValue={page?.title ?? ""} className={inputClass} />
          </label>
          <label className="space-y-1.5">
            <span className="text-sm font-semibold">اسلاگ *</span>
            <input name="slug" required defaultValue={page?.slug ?? ""} dir="ltr" className={inputClass} />
          </label>
          <label className="space-y-1.5">
            <span className="text-sm font-semibold">نوع صفحه</span>
            <select name="type" defaultValue={page?.type ?? "custom"} className={selectClass}>
              <option value="custom">صفحه سفارشی</option>
              <option value="about">درباره ما</option>
              <option value="contact">تماس با ما</option>
              <option value="policy">قوانین و سیاست‌ها</option>
            </select>
          </label>
          <label className="space-y-1.5">
            <span className="text-sm font-semibold">وضعیت انتشار</span>
            <select name="status" defaultValue={page?.status ?? "draft"} className={selectClass}>
              <option value="draft">پیش‌نویس</option>
              <option value="published">منتشرشده / زمان‌بندی‌شده</option>
              <option value="archived">بایگانی</option>
            </select>
          </label>
          <label className="space-y-1.5">
            <span className="text-sm font-semibold">زمان انتشار (اختیاری)</span>
            <input
              type="datetime-local"
              name="publishAt"
              defaultValue={toDatetimeLocalValue(page?.publishAt)}
              className={inputClass}
            />
          </label>
          <div className="flex items-end">
            <p className="text-xs leading-6 text-muted-foreground">
              برای انتشار زمان‌بندی‌شده، وضعیت را «منتشرشده» بگذارید و زمان آینده را وارد کنید.
            </p>
          </div>
          <label className="space-y-1.5 md:col-span-2">
            <span className="text-sm font-semibold">محتوای صفحه</span>
            <textarea name="body" rows={14} defaultValue={page?.body ?? ""} className={textareaClass} />
          </label>
        </div>
      </section>

      <section className={cardClass}>
        <h2 className="mb-4 text-base font-bold">سئو</h2>
        <div className="grid gap-4 md:grid-cols-2">
          <label className="space-y-1.5">
            <span className="text-sm font-semibold">عنوان سئو</span>
            <input name="seoTitle" defaultValue={page?.seo?.title ?? ""} className={inputClass} />
          </label>
          <label className="space-y-1.5">
            <span className="text-sm font-semibold">دستور robots</span>
            <input
              name="seoRobots"
              defaultValue={page?.seo?.robots ?? "index, follow"}
              dir="ltr"
              className={inputClass}
            />
          </label>
          <label className="space-y-1.5 md:col-span-2">
            <span className="text-sm font-semibold">توضیحات متا</span>
            <textarea
              name="seoDescription"
              rows={2}
              defaultValue={page?.seo?.description ?? ""}
              className={textareaClass}
            />
          </label>
          <label className="space-y-1.5 md:col-span-2">
            <span className="text-sm font-semibold">Canonical</span>
            <input name="seoCanonical" defaultValue={page?.seo?.canonical ?? ""} dir="ltr" className={inputClass} />
          </label>
        </div>
      </section>

      <div className="flex items-center gap-3">
        <button type="submit" className={btnPrimary}>
          ذخیره صفحه
        </button>
        <Link href="/admin/pages" className={btnSecondary}>
          بازگشت
        </Link>
      </div>
    </form>
  );
}
