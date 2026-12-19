import Link from "next/link";
import { saveBrandAction } from "@/app/(admin)/admin/actions";
import { btnPrimary, btnSecondary, cardClass, inputClass, selectClass } from "./ui";

export default function BrandForm({
  brand,
  media,
}: {
  brand: { id: string; name: string; slug: string; logoId: string | null } | null;
  media: { id: string; key: string; altText: string | null }[];
}) {
  return (
    <form action={saveBrandAction} className={`${cardClass} max-w-2xl space-y-4`}>
      {brand && <input type="hidden" name="id" value={brand.id} />}
      <div className="grid gap-4 md:grid-cols-2">
        <label className="space-y-1.5">
          <span className="text-sm font-semibold">نام برند *</span>
          <input name="name" required defaultValue={brand?.name ?? ""} className={inputClass} />
        </label>
        <label className="space-y-1.5">
          <span className="text-sm font-semibold">اسلاگ *</span>
          <input name="slug" required defaultValue={brand?.slug ?? ""} dir="ltr" className={inputClass} />
        </label>
        <label className="space-y-1.5 md:col-span-2">
          <span className="text-sm font-semibold">لوگو</span>
          <select name="logoId" defaultValue={brand?.logoId ?? ""} className={selectClass}>
            <option value="">بدون لوگو</option>
            {media.map((item) => (
              <option key={item.id} value={item.id}>
                {item.altText ?? item.key}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="flex items-center gap-3">
        <button type="submit" className={btnPrimary}>
          ذخیره برند
        </button>
        <Link href="/admin/brands" className={btnSecondary}>
          بازگشت
        </Link>
      </div>
    </form>
  );
}
