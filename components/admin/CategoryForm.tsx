import Link from "next/link";
import { saveCategoryAction } from "@/app/(admin)/admin/actions";
import {
  btnPrimary,
  btnSecondary,
  cardClass,
  inputClass,
  selectClass,
  textareaClass,
} from "./ui";

export default function CategoryForm({
  category,
  categories,
  attributes,
  media,
}: {
  category: {
    id: string;
    name: string;
    slug: string;
    description: string | null;
    parentId: string | null;
    status: string;
    sortOrder: number;
    imageId: string | null;
    assigned: { attributeId: string; isFilterable: boolean }[];
  } | null;
  categories: { id: string; name: string; parentId: string | null; sortOrder: number }[];
  attributes: { id: string; name: string; code: string; type: string }[];
  media: { id: string; key: string; altText: string | null }[];
}) {
  const availableParents = categories.filter((item) => item.id !== category?.id);

  return (
    <form action={saveCategoryAction} className="space-y-5">
      {category && <input type="hidden" name="id" value={category.id} />}

      <section className={cardClass}>
        <div className="grid gap-4 md:grid-cols-2">
          <label className="space-y-1.5">
            <span className="text-sm font-semibold">نام دسته‌بندی *</span>
            <input name="name" required defaultValue={category?.name ?? ""} className={inputClass} />
          </label>
          <label className="space-y-1.5">
            <span className="text-sm font-semibold">اسلاگ *</span>
            <input
              name="slug"
              required
              defaultValue={category?.slug ?? ""}
              dir="ltr"
              className={inputClass}
            />
          </label>
          <label className="space-y-1.5">
            <span className="text-sm font-semibold">دسته والد</span>
            <select name="parentId" defaultValue={category?.parentId ?? ""} className={selectClass}>
              <option value="">دسته اصلی (ریشه)</option>
              {availableParents.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </select>
          </label>
          <label className="space-y-1.5">
            <span className="text-sm font-semibold">وضعیت</span>
            <select name="status" defaultValue={category?.status ?? "published"} className={selectClass}>
              <option value="published">منتشرشده</option>
              <option value="draft">پیش‌نویس</option>
              <option value="archived">بایگانی</option>
            </select>
          </label>
          <label className="space-y-1.5">
            <span className="text-sm font-semibold">ترتیب نمایش</span>
            <input
              name="sortOrder"
              type="number"
              defaultValue={category?.sortOrder ?? 0}
              className={inputClass}
            />
          </label>
          <label className="space-y-1.5">
            <span className="text-sm font-semibold">تصویر دسته‌بندی</span>
            <select name="imageId" defaultValue={category?.imageId ?? ""} className={selectClass}>
              <option value="">بدون تصویر</option>
              {media.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.altText ?? item.key}
                </option>
              ))}
            </select>
          </label>
          <label className="space-y-1.5 md:col-span-2">
            <span className="text-sm font-semibold">توضیحات</span>
            <textarea
              name="description"
              rows={4}
              defaultValue={category?.description ?? ""}
              className={textareaClass}
            />
          </label>
        </div>
      </section>

      <section className={cardClass}>
        <h2 className="mb-1 text-base font-bold">ویژگی‌های دسته‌بندی</h2>
        <p className="mb-4 text-xs text-muted-foreground">
          ویژگی‌هایی که برای این دسته فعال است و کدام‌یک به‌عنوان فیلتر قابل استفاده باشد را انتخاب کنید.
        </p>
        {attributes.length === 0 ? (
          <p className="text-sm text-muted-foreground">هنوز ویژگی‌ای تعریف نشده است.</p>
        ) : (
          <div className="grid gap-2 sm:grid-cols-2">
            {attributes.map((attribute) => {
              const assigned = category?.assigned.find((item) => item.attributeId === attribute.id);
              return (
                <div
                  key={attribute.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border/70 px-3 py-2"
                >
                  <label className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      name={`attr_${attribute.id}`}
                      defaultChecked={Boolean(assigned)}
                      className="size-4 accent-[var(--accent)]"
                    />
                    {attribute.name}
                    <span className="text-[11px] text-muted-foreground" dir="ltr">
                      {attribute.code}
                    </span>
                  </label>
                  <label className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <input
                      type="checkbox"
                      name={`filter_${attribute.id}`}
                      defaultChecked={assigned?.isFilterable ?? false}
                      className="size-3.5 accent-[var(--accent)]"
                    />
                    قابل فیلتر
                  </label>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <div className="flex items-center gap-3">
        <button type="submit" className={btnPrimary}>
          ذخیره دسته‌بندی
        </button>
        <Link href="/admin/categories" className={btnSecondary}>
          بازگشت
        </Link>
      </div>
    </form>
  );
}
