import Link from "next/link";
import { Plus, Save } from "lucide-react";
import { requireStaff } from "@/src/lib/admin/auth";
import { listAllHomepageBlocks } from "@/src/repositories/content";
import {
  deleteHomepageBlockAction,
  saveHomepageBlockAction,
} from "@/app/(admin)/admin/actions";
import {
  AdminPageHeader,
  btnDanger,
  btnPrimary,
  btnSecondary,
  cardClass,
  inputClass,
  Notice,
  selectClass,
  textareaClass,
} from "@/components/admin/ui";

export const metadata = { title: "مدیریت صفحه اصلی" };

const BLOCK_TYPES = [
  { value: "hero", label: "بنر اصلی (hero)" },
  { value: "categories", label: "نوار دسته‌بندی‌ها" },
  { value: "promo", label: "بنر تبلیغاتی (promo)" },
  { value: "product_section", label: "بخش محصولات" },
  { value: "trust", label: "بخش اعتمادسازی" },
  { value: "custom_text", label: "متن سفارشی" },
];

const BLOCK_HELP =
  'نمونه props: hero → {} یا slides؛ categories → {"limit":6}؛ promo → {"src":"/images/...","title":"...","description":"...","href":"/categories/...","buttonText":"...","direction":"left|right"}؛ product_section → {"source":"offers|newest","title":"...","href":"/products","limit":8}';

export default async function AdminHomepagePage(
  props: PageProps<"/admin/homepage">,
) {
  await requireStaff("homepage.manage");
  const blocks = await listAllHomepageBlocks();
  const params = await props.searchParams;

  return (
    <div>
      <AdminPageHeader
        title="مدیریت صفحه اصلی"
        description="چیدمان، ترتیب و فعال‌بودن بخش‌های صفحه اصلی"
        actions={
          <Link href="/" target="_blank" className={btnSecondary}>
            مشاهده صفحه اصلی
          </Link>
        }
      />
      {params.saved === "1" && (
        <Notice kind="success">بلوک‌های صفحه اصلی ذخیره شد.</Notice>
      )}
      {params.deleted === "1" && <Notice kind="success">بلوک حذف شد.</Notice>}
      {typeof params.error === "string" && (
        <Notice kind="error">{params.error}</Notice>
      )}

      <div className="mb-5 rounded-2xl border border-sky-300 bg-sky-50 p-4 text-xs leading-6 text-sky-900">
        <p className="font-bold">راهنمای انواع بلوک</p>
        <p className="mt-1">{BLOCK_HELP}</p>
      </div>

      <div className="space-y-4">
        {blocks.map((block) => (
          <form
            key={block.id}
            action={saveHomepageBlockAction}
            className={`${cardClass} grid gap-3 md:grid-cols-12 md:items-start`}
          >
            <input type="hidden" name="id" value={block.id} />
            <label className="space-y-1.5 md:col-span-3">
              <span className="text-xs font-semibold text-muted-foreground">
                نوع بلوک
              </span>
              <select
                name="type"
                defaultValue={block.type}
                className={selectClass}
              >
                {BLOCK_TYPES.map((type) => (
                  <option key={type.value} value={type.value}>
                    {type.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="space-y-1.5 md:col-span-3">
              <span className="text-xs font-semibold text-muted-foreground">
                عنوان (اختیاری)
              </span>
              <input
                name="title"
                defaultValue={block.title ?? ""}
                className={inputClass}
              />
            </label>
            <label className="space-y-1.5 md:col-span-1">
              <span className="text-xs font-semibold text-muted-foreground">
                ترتیب
              </span>
              <input
                name="sortOrder"
                type="number"
                defaultValue={block.sortOrder}
                className={inputClass}
              />
            </label>
            <label className="flex items-center gap-2 pt-6 text-sm md:col-span-1">
              <input
                type="checkbox"
                name="isActive"
                value="1"
                defaultChecked={block.isActive}
                className="size-4 accent-[var(--accent)]"
              />
              فعال
            </label>
            <label className="space-y-1.5 md:col-span-12">
              <span className="text-xs font-semibold text-muted-foreground">
                props (JSON)
              </span>
              <textarea
                name="props"
                rows={3}
                defaultValue={JSON.stringify(block.props, null, 2)}
                dir="ltr"
                className={`${textareaClass} font-mono text-xs`}
              />
            </label>
            <div className="flex items-center gap-2 md:col-span-12">
              <button type="submit" className={btnPrimary}>
                <Save className="size-4" />
                ذخیره
              </button>
            </div>
          </form>
        ))}

        <div className="flex justify-end">
          <form action={deleteHomepageBlockAction} className="contents">
            {blocks.length === 0 && (
              <p className="text-sm text-muted-foreground">
                هنوز بلوکی ثبت نشده؛ پیش‌فرض‌های کد نمایش داده می‌شوند.
              </p>
            )}
          </form>
        </div>

        {blocks.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {blocks.map((block) => (
              <form key={`del-${block.id}`} action={deleteHomepageBlockAction}>
                <input type="hidden" name="id" value={block.id} />
                <button type="submit" className={btnDanger}>
                  حذف بلوک {block.type}
                </button>
              </form>
            ))}
          </div>
        )}
      </div>

      <form
        action={saveHomepageBlockAction}
        className={`${cardClass} mt-8 grid gap-3 md:grid-cols-6`}
      >
        <h2 className="flex items-center gap-2 text-base font-bold md:col-span-6">
          <Plus className="size-4 text-accent" />
          افزودن بلوک جدید
        </h2>
        <label className="space-y-1.5 md:col-span-2">
          <span className="text-xs font-semibold text-muted-foreground">
            نوع بلوک
          </span>
          <select
            name="type"
            defaultValue="custom_text"
            className={selectClass}
          >
            {BLOCK_TYPES.map((type) => (
              <option key={type.value} value={type.value}>
                {type.label}
              </option>
            ))}
          </select>
        </label>
        <label className="space-y-1.5 md:col-span-2">
          <span className="text-xs font-semibold text-muted-foreground">
            عنوان
          </span>
          <input name="title" className={inputClass} />
        </label>
        <label className="space-y-1.5 md:col-span-1">
          <span className="text-xs font-semibold text-muted-foreground">
            ترتیب
          </span>
          <input
            name="sortOrder"
            type="number"
            defaultValue={blocks.length}
            className={inputClass}
          />
        </label>
        <label className="flex items-center gap-2 pt-6 text-sm md:col-span-1">
          <input
            type="checkbox"
            name="isActive"
            value="1"
            defaultChecked
            className="size-4 accent-[var(--accent)]"
          />
          فعال
        </label>
        <label className="space-y-1.5 md:col-span-6">
          <span className="text-xs font-semibold text-muted-foreground">
            props (JSON)
          </span>
          <textarea
            name="props"
            rows={3}
            defaultValue="{}"
            dir="ltr"
            className={`${textareaClass} font-mono text-xs`}
          />
        </label>
        <div className="md:col-span-6">
          <button type="submit" className={btnPrimary}>
            <Plus className="size-4" />
            افزودن بلوک
          </button>
        </div>
      </form>
    </div>
  );
}
