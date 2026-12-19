import Link from "next/link";
import { saveProductAction } from "@/app/(admin)/admin/actions";
import {
  btnPrimary,
  btnSecondary,
  cardClass,
  inputClass,
  selectClass,
  textareaClass,
  toDatetimeLocalValue,
} from "./ui";
import { rialToToman } from "@/src/lib/money";

type CategoryOption = {
  id: string;
  name: string;
  parentId: string | null;
  sortOrder: number;
};

function withDepth(categories: CategoryOption[]): { category: CategoryOption; depth: number }[] {
  const byId = new Map(categories.map((category) => [category.id, category]));
  return categories
    .map((category) => {
      let depth = 0;
      let current: CategoryOption | undefined = category;
      const seen = new Set<string>();
      while (current?.parentId && !seen.has(current.parentId)) {
        seen.add(current.parentId);
        depth += 1;
        current = byId.get(current.parentId);
      }
      return { category, depth };
    })
    .sort((a, b) => a.depth - b.depth || a.category.sortOrder - b.category.sortOrder);
}

export default function ProductForm({
  product,
  brands,
  categories,
  media,
}: {
  product: {
    id: string;
    name: string;
    slug: string;
    sku: string;
    brandId: string | null;
    status: string;
    publishAt: Date | null;
    shortDescription: string | null;
    longDescription: string | null;
    warrantyInfo: string | null;
    shippingInfo: string | null;
    priceRial: number | null;
    compareAtRial: number | null;
    stock: number;
    lowStockThreshold: number;
    categoryIds: string[];
    primaryCategoryId: string | null;
    mediaIds: string[];
    seo: {
      title: string | null;
      description: string | null;
      canonical: string | null;
      robots: string;
    } | null;
  } | null;
  brands: { id: string; name: string }[];
  categories: CategoryOption[];
  media: { id: string; key: string; altText: string | null }[];
}) {
  const categoryOptions = withDepth(categories);

  return (
    <form action={saveProductAction} className="space-y-5">
      {product && <input type="hidden" name="id" value={product.id} />}

      <section className={cardClass}>
        <h2 className="mb-4 text-base font-bold">اطلاعات پایه</h2>
        <div className="grid gap-4 md:grid-cols-2">
          <label className="space-y-1.5">
            <span className="text-sm font-semibold">نام محصول *</span>
            <input name="name" required defaultValue={product?.name ?? ""} className={inputClass} />
          </label>
          <label className="space-y-1.5">
            <span className="text-sm font-semibold">اسلاگ *</span>
            <input name="slug" required defaultValue={product?.slug ?? ""} dir="ltr" className={inputClass} />
          </label>
          <label className="space-y-1.5">
            <span className="text-sm font-semibold">کد کالا (SKU) *</span>
            <input name="sku" required defaultValue={product?.sku ?? ""} dir="ltr" className={inputClass} />
          </label>
          <label className="space-y-1.5">
            <span className="text-sm font-semibold">برند</span>
            <select name="brandId" defaultValue={product?.brandId ?? ""} className={selectClass}>
              <option value="">بدون برند</option>
              {brands.map((brand) => (
                <option key={brand.id} value={brand.id}>
                  {brand.name}
                </option>
              ))}
            </select>
          </label>
          <label className="space-y-1.5">
            <span className="text-sm font-semibold">وضعیت انتشار</span>
            <select name="status" defaultValue={product?.status ?? "draft"} className={selectClass}>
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
              defaultValue={toDatetimeLocalValue(product?.publishAt)}
              className={inputClass}
            />
          </label>
        </div>
      </section>

      <section className={cardClass}>
        <h2 className="mb-4 text-base font-bold">توضیحات و گارانتی</h2>
        <div className="grid gap-4">
          <label className="space-y-1.5">
            <span className="text-sm font-semibold">توضیح کوتاه</span>
            <textarea
              name="shortDescription"
              rows={3}
              defaultValue={product?.shortDescription ?? ""}
              className={textareaClass}
            />
          </label>
          <label className="space-y-1.5">
            <span className="text-sm font-semibold">توضیح کامل</span>
            <textarea
              name="longDescription"
              rows={8}
              defaultValue={product?.longDescription ?? ""}
              className={textareaClass}
            />
          </label>
          <div className="grid gap-4 md:grid-cols-2">
            <label className="space-y-1.5">
              <span className="text-sm font-semibold">گارانتی</span>
              <input name="warrantyInfo" defaultValue={product?.warrantyInfo ?? ""} className={inputClass} />
            </label>
            <label className="space-y-1.5">
              <span className="text-sm font-semibold">اطلاعات ارسال</span>
              <input name="shippingInfo" defaultValue={product?.shippingInfo ?? ""} className={inputClass} />
            </label>
          </div>
        </div>
      </section>

      <section className={cardClass}>
        <h2 className="mb-4 text-base font-bold">قیمت و موجودی</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <label className="space-y-1.5">
            <span className="text-sm font-semibold">قیمت (تومان)</span>
            <input
              name="priceToman"
              type="number"
              min={0}
              step={1000}
              defaultValue={product?.priceRial != null ? rialToToman(product.priceRial) : ""}
              className={inputClass}
            />
            <span className="block text-[11px] text-muted-foreground">خالی = تماس بگیرید</span>
          </label>
          <label className="space-y-1.5">
            <span className="text-sm font-semibold">قیمت قبل از تخفیف (تومان)</span>
            <input
              name="compareAtToman"
              type="number"
              min={0}
              step={1000}
              defaultValue={product?.compareAtRial != null ? rialToToman(product.compareAtRial) : ""}
              className={inputClass}
            />
          </label>
          <label className="space-y-1.5">
            <span className="text-sm font-semibold">موجودی</span>
            <input
              name="stock"
              type="number"
              min={0}
              defaultValue={product?.stock ?? 0}
              className={inputClass}
            />
          </label>
          <label className="space-y-1.5">
            <span className="text-sm font-semibold">آستانه کم‌موجودی</span>
            <input
              name="lowStockThreshold"
              type="number"
              min={0}
              defaultValue={product?.lowStockThreshold ?? 3}
              className={inputClass}
            />
          </label>
        </div>
      </section>

      <div className="grid gap-5 xl:grid-cols-2">
        <section className={cardClass}>
          <h2 className="mb-4 text-base font-bold">دسته‌بندی‌ها</h2>
          <div className="max-h-72 space-y-2 overflow-y-auto rounded-xl border border-border/70 p-3">
            {categoryOptions.map(({ category, depth }) => (
              <label
                key={category.id}
                className="flex items-center gap-2 text-sm"
                style={{ paddingInlineStart: `${depth * 16}px` }}
              >
                <input
                  type="checkbox"
                  name="categoryIds"
                  value={category.id}
                  defaultChecked={product?.categoryIds.includes(category.id) ?? false}
                  className="size-4 accent-[var(--accent)]"
                />
                {category.name}
              </label>
            ))}
          </div>
          <label className="mt-3 block space-y-1.5">
            <span className="text-sm font-semibold">دسته‌بندی اصلی</span>
            <select
              name="primaryCategoryId"
              defaultValue={product?.primaryCategoryId ?? ""}
              className={selectClass}
            >
              <option value="">اولین دسته انتخاب‌شده</option>
              {categoryOptions.map(({ category }) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
          </label>
        </section>

        <section className={cardClass}>
          <h2 className="mb-4 text-base font-bold">تصاویر محصول</h2>
          <div className="max-h-80 space-y-2 overflow-y-auto rounded-xl border border-border/70 p-3">
            {media.length === 0 && (
              <p className="text-sm text-muted-foreground">هنوز فایلی در کتابخانه رسانه نیست.</p>
            )}
            {media.map((item) => (
              <label key={item.id} className="flex items-center gap-2 text-xs" dir="ltr">
                <input
                  type="checkbox"
                  name="mediaIds"
                  value={item.id}
                  defaultChecked={product?.mediaIds.includes(item.id) ?? false}
                  className="size-4 accent-[var(--accent)]"
                />
                <span className="truncate text-muted-foreground">
                  {item.altText ?? item.key.split("/").pop()}
                </span>
              </label>
            ))}
          </div>
        </section>
      </div>

      <section className={cardClass}>
        <h2 className="mb-4 text-base font-bold">سئو</h2>
        <div className="grid gap-4 md:grid-cols-2">
          <label className="space-y-1.5">
            <span className="text-sm font-semibold">عنوان سئو</span>
            <input name="seoTitle" defaultValue={product?.seo?.title ?? ""} className={inputClass} />
          </label>
          <label className="space-y-1.5">
            <span className="text-sm font-semibold">دستور robots</span>
            <input
              name="seoRobots"
              defaultValue={product?.seo?.robots ?? "index, follow"}
              dir="ltr"
              className={inputClass}
            />
          </label>
          <label className="space-y-1.5 md:col-span-2">
            <span className="text-sm font-semibold">توضیحات متا</span>
            <textarea
              name="seoDescription"
              rows={2}
              defaultValue={product?.seo?.description ?? ""}
              className={textareaClass}
            />
          </label>
          <label className="space-y-1.5 md:col-span-2">
            <span className="text-sm font-semibold">Canonical (اختیاری)</span>
            <input
              name="seoCanonical"
              defaultValue={product?.seo?.canonical ?? ""}
              dir="ltr"
              className={inputClass}
            />
          </label>
        </div>
      </section>

      <div className="flex items-center gap-3">
        <button type="submit" className={btnPrimary}>
          ذخیره محصول
        </button>
        <Link href="/admin/products" className={btnSecondary}>
          بازگشت به فهرست
        </Link>
      </div>
    </form>
  );
}
