import Link from "next/link";
import { Plus } from "lucide-react";
import { requireStaff } from "@/src/lib/admin/auth";
import { listAttributesWithOptions } from "@/src/repositories/admin";
import { deleteAttributeAction } from "@/app/(admin)/admin/actions";
import {
  AdminPageHeader,
  btnDanger,
  btnPrimary,
  btnSecondary,
  cardClass,
  Notice,
} from "@/components/admin/ui";

export const metadata = { title: "ویژگی‌ها" };

export default async function AdminAttributesPage(props: PageProps<"/admin/attributes">) {
  await requireStaff("attributes.manage");
  const attributes = await listAttributesWithOptions();
  const params = await props.searchParams;

  return (
    <div>
      <AdminPageHeader
        title="ویژگی‌ها"
        description="تعریف مشخصات فنی و گزینه‌های قابل فیلتر برای دسته‌بندی‌ها"
        actions={
          <Link href="/admin/attributes/new" className={btnPrimary}>
            <Plus className="size-4" />
            ویژگی جدید
          </Link>
        }
      />
      {params.saved === "1" && <Notice kind="success">ویژگی ذخیره شد.</Notice>}
      {params.deleted === "1" && <Notice kind="success">ویژگی حذف شد.</Notice>}
      {typeof params.error === "string" && <Notice kind="error">{params.error}</Notice>}

      {attributes.length === 0 ? (
        <div className={`${cardClass} text-sm text-muted-foreground`}>هنوز ویژگی‌ای تعریف نشده است.</div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {attributes.map((attribute) => (
            <div key={attribute.id} className={cardClass}>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="font-bold">{attribute.name}</h2>
                  <p className="mt-1 text-xs text-muted-foreground" dir="ltr">
                    {attribute.code} · {attribute.type}
                    {attribute.unit ? ` · ${attribute.unit}` : ""}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Link href={`/admin/attributes/${attribute.id}`} className={btnSecondary}>
                    ویرایش
                  </Link>
                  <form action={deleteAttributeAction}>
                    <input type="hidden" name="id" value={attribute.id} />
                    <button type="submit" className={btnDanger}>
                      حذف
                    </button>
                  </form>
                </div>
              </div>
              {attribute.options.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {attribute.options.map((option) => (
                    <span
                      key={option.id}
                      className="rounded-full border border-border px-2.5 py-0.5 text-xs text-muted-foreground"
                    >
                      {option.value}
                    </span>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
