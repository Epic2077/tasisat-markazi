import { Upload } from "lucide-react";
import { requireStaff } from "@/src/lib/admin/auth";
import { listMediaLibrary } from "@/src/repositories/admin";
import { deleteMediaAction, uploadMediaAction } from "@/app/(admin)/admin/actions";
import {
  AdminPageHeader,
  btnDanger,
  btnPrimary,
  cardClass,
  inputClass,
  Notice,
} from "@/components/admin/ui";
import { toPersianDigits } from "@/src/lib/persian";

export const metadata = { title: "کتابخانه رسانه" };

function formatSize(bytes: number): string {
  if (bytes <= 0) return "—";
  if (bytes < 1024) return `${toPersianDigits(bytes)} بایت`;
  if (bytes < 1024 * 1024) return `${toPersianDigits(Math.round(bytes / 1024))} کیلوبایت`;
  return `${toPersianDigits((bytes / (1024 * 1024)).toFixed(1))} مگابایت`;
}

export default async function AdminMediaPage(props: PageProps<"/admin/media">) {
  await requireStaff("media.manage");
  const assets = await listMediaLibrary();
  const params = await props.searchParams;

  return (
    <div>
      <AdminPageHeader
        title="کتابخانه رسانه"
        description={`${toPersianDigits(assets.length)} فایل ذخیره‌شده`}
      />
      {params.saved === "1" && <Notice kind="success">فایل رسانه اضافه شد.</Notice>}
      {params.deleted === "1" && <Notice kind="success">فایل حذف شد.</Notice>}
      {typeof params.error === "string" && <Notice kind="error">{params.error}</Notice>}

      <form action={uploadMediaAction} className={`${cardClass} mb-6 grid gap-4 md:grid-cols-4`}>
        <label className="space-y-1.5 md:col-span-2">
          <span className="text-sm font-semibold">آپلود فایل تصویری (حداکثر ۱۰ مگابایت)</span>
          <input type="file" name="file" accept="image/*" className={inputClass} />
        </label>
        <label className="space-y-1.5">
          <span className="text-sm font-semibold">یا آدرس تصویر</span>
          <input name="url" dir="ltr" placeholder="https://… یا /images/…" className={inputClass} />
        </label>
        <label className="space-y-1.5">
          <span className="text-sm font-semibold">متن جایگزین (alt)</span>
          <input name="altText" className={inputClass} />
        </label>
        <div className="md:col-span-4">
          <button type="submit" className={btnPrimary}>
            <Upload className="size-4" />
            افزودن به کتابخانه
          </button>
        </div>
      </form>

      {assets.length === 0 ? (
        <div className={`${cardClass} text-sm text-muted-foreground`}>هنوز فایلی اضافه نشده است.</div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5">
          {assets.map((asset) => (
            <div key={asset.id} className="overflow-hidden rounded-2xl border border-border/70 bg-card">
              <div className="relative aspect-square overflow-hidden bg-muted">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={asset.key} alt={asset.altText ?? asset.key} className="size-full object-cover" loading="lazy" />
              </div>
              <div className="space-y-2 p-3">
                <p className="truncate text-xs text-muted-foreground" dir="ltr" title={asset.key}>
                  {asset.key}
                </p>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] text-muted-foreground">{formatSize(asset.sizeBytes)}</span>
                  <form action={deleteMediaAction}>
                    <input type="hidden" name="id" value={asset.id} />
                    <button type="submit" className={btnDanger}>
                      حذف
                    </button>
                  </form>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
