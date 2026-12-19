import Link from "next/link";
import { Plus } from "lucide-react";
import { requireStaff } from "@/src/lib/admin/auth";
import { listBrands } from "@/src/repositories/admin";
import { deleteBrandAction } from "@/app/(admin)/admin/actions";
import {
  AdminPageHeader,
  btnDanger,
  btnPrimary,
  btnSecondary,
  cardClass,
  Notice,
} from "@/components/admin/ui";

export const metadata = { title: "برندها" };

export default async function AdminBrandsPage(props: PageProps<"/admin/brands">) {
  await requireStaff("brands.manage");
  const brands = await listBrands();
  const params = await props.searchParams;

  return (
    <div>
      <AdminPageHeader
        title="برندها"
        description="مدیریت برندهای کاتالوگ"
        actions={
          <Link href="/admin/brands/new" className={btnPrimary}>
            <Plus className="size-4" />
            برند جدید
          </Link>
        }
      />
      {params.saved === "1" && <Notice kind="success">برند ذخیره شد.</Notice>}
      {params.deleted === "1" && <Notice kind="success">برند حذف شد.</Notice>}
      {typeof params.error === "string" && <Notice kind="error">{params.error}</Notice>}

      <div className={`${cardClass} overflow-x-auto p-0`}>
        <table className="w-full min-w-[520px] text-sm">
          <thead className="border-b border-border/70 bg-muted/40 text-xs text-muted-foreground">
            <tr>
              <th className="px-4 py-3 text-right font-semibold">نام برند</th>
              <th className="px-4 py-3 text-right font-semibold">اسلاگ</th>
              <th className="px-4 py-3 text-left font-semibold">عملیات</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/60">
            {brands.map((brand) => (
              <tr key={brand.id} className="hover:bg-muted/30">
                <td className="px-4 py-3 font-semibold">{brand.name}</td>
                <td className="px-4 py-3 text-muted-foreground" dir="ltr">
                  {brand.slug}
                </td>
                <td className="px-4 py-3">
                  <div className="flex justify-end gap-2">
                    <Link href={`/admin/brands/${brand.id}`} className={btnSecondary}>
                      ویرایش
                    </Link>
                    <form action={deleteBrandAction}>
                      <input type="hidden" name="id" value={brand.id} />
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
