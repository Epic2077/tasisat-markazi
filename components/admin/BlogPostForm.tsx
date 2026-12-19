import Link from "next/link";
import { saveBlogPostAction } from "@/app/(admin)/admin/actions";
import {
  btnPrimary,
  btnSecondary,
  cardClass,
  inputClass,
  selectClass,
  textareaClass,
  toDatetimeLocalValue,
} from "./ui";

export default function BlogPostForm({
  post,
  categories,
  media,
}: {
  post: {
    id: string;
    title: string;
    slug: string;
    excerpt: string | null;
    body: string | null;
    coverMediaId: string | null;
    categoryId: string | null;
    status: string;
    publishAt: Date | null;
    tags: string[];
    seo: {
      title: string | null;
      description: string | null;
      canonical: string | null;
      robots: string;
    } | null;
  } | null;
  categories: { id: string; name: string }[];
  media: { id: string; key: string; altText: string | null }[];
}) {
  return (
    <form action={saveBlogPostAction} className="space-y-5">
      {post && <input type="hidden" name="id" value={post.id} />}

      <section className={cardClass}>
        <div className="grid gap-4 md:grid-cols-2">
          <label className="space-y-1.5">
            <span className="text-sm font-semibold">عنوان مقاله *</span>
            <input name="title" required defaultValue={post?.title ?? ""} className={inputClass} />
          </label>
          <label className="space-y-1.5">
            <span className="text-sm font-semibold">اسلاگ *</span>
            <input name="slug" required defaultValue={post?.slug ?? ""} dir="ltr" className={inputClass} />
          </label>
          <label className="space-y-1.5">
            <span className="text-sm font-semibold">دسته بلاگ</span>
            <select name="categoryId" defaultValue={post?.categoryId ?? ""} className={selectClass}>
              <option value="">بدون دسته</option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
          </label>
          <label className="space-y-1.5">
            <span className="text-sm font-semibold">تصویر کاور</span>
            <select name="coverMediaId" defaultValue={post?.coverMediaId ?? ""} className={selectClass}>
              <option value="">بدون تصویر</option>
              {media.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.altText ?? item.key}
                </option>
              ))}
            </select>
          </label>
          <label className="space-y-1.5">
            <span className="text-sm font-semibold">وضعیت انتشار</span>
            <select name="status" defaultValue={post?.status ?? "draft"} className={selectClass}>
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
              defaultValue={toDatetimeLocalValue(post?.publishAt)}
              className={inputClass}
            />
          </label>
          <label className="space-y-1.5 md:col-span-2">
            <span className="text-sm font-semibold">خلاصه مقاله</span>
            <textarea name="excerpt" rows={2} defaultValue={post?.excerpt ?? ""} className={textareaClass} />
          </label>
          <label className="space-y-1.5 md:col-span-2">
            <span className="text-sm font-semibold">متن مقاله</span>
            <textarea name="body" rows={14} defaultValue={post?.body ?? ""} className={textareaClass} />
          </label>
          <label className="space-y-1.5 md:col-span-2">
            <span className="text-sm font-semibold">برچسب‌ها (با کاما یا خط جدید جدا کنید)</span>
            <textarea
              name="tags"
              rows={2}
              defaultValue={(post?.tags ?? []).join("، ")}
              className={textareaClass}
            />
          </label>
        </div>
      </section>

      <section className={cardClass}>
        <h2 className="mb-4 text-base font-bold">سئو</h2>
        <div className="grid gap-4 md:grid-cols-2">
          <label className="space-y-1.5">
            <span className="text-sm font-semibold">عنوان سئو</span>
            <input name="seoTitle" defaultValue={post?.seo?.title ?? ""} className={inputClass} />
          </label>
          <label className="space-y-1.5">
            <span className="text-sm font-semibold">دستور robots</span>
            <input
              name="seoRobots"
              defaultValue={post?.seo?.robots ?? "index, follow"}
              dir="ltr"
              className={inputClass}
            />
          </label>
          <label className="space-y-1.5 md:col-span-2">
            <span className="text-sm font-semibold">توضیحات متا</span>
            <textarea
              name="seoDescription"
              rows={2}
              defaultValue={post?.seo?.description ?? ""}
              className={textareaClass}
            />
          </label>
          <label className="space-y-1.5 md:col-span-2">
            <span className="text-sm font-semibold">Canonical</span>
            <input name="seoCanonical" defaultValue={post?.seo?.canonical ?? ""} dir="ltr" className={inputClass} />
          </label>
        </div>
      </section>

      <div className="flex items-center gap-3">
        <button type="submit" className={btnPrimary}>
          ذخیره مقاله
        </button>
        <Link href="/admin/blog" className={btnSecondary}>
          بازگشت
        </Link>
      </div>
    </form>
  );
}
