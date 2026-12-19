import Link from "next/link";
import type { Route } from "next";
import { Plus, Search } from "lucide-react";
import { requireStaff, staffHasPermission } from "@/src/lib/admin/auth";
import { listAdminProducts } from "@/src/repositories/admin";
import { deleteProductAction } from "@/app/(admin)/admin/actions";
import {
  AdminPageHeader,
  btnDanger,
  btnPrimary,
  btnSecondary,
  cardClass,
  inputClass,
  Notice,
  selectClass,
  StatusBadge,
} from "@/components/admin/ui";
import { formatToman } from "@/src/lib/money";
import { toPersianDigits } from "@/src/lib/persian";

export const metadata = { title: "مدیریت محصولات" };

const PAGE_SIZE = 20;

export default async function AdminProductsPage(props: PageProps<"/admin/products">) {
  const staff = await requireStaff("products.view");
  const canManage = staffHasPermission(staff, "products.manage");
  const params = await props.searchParams;
  const q = typeof params.q === "string" ? params.q.trim() : "";
  const status = typeof params.status === "string" ? params.status : "";
  const page = Math.max(1, Number(params.page) || 1);

  const { rows, total } = await listAdminProducts({ q, status, page, pageSize: PAGE_SIZE });
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const buildHref = (targetPage: number) => {
    const search = new URLSearchParams();
    if (q) search.set("q", q);
    if (status) search.set("status", status);
    if (targetPage > 1) search.set("page", String(targetPage));
    const query = search.toString();
    return `/admin/products${query ? `?${query}` : ""}` as Route;
  };

  return (
    <div>
      <AdminPageHeader
        title="محصولات"
        description={`${toPersianDigits(total)} محصول در کاتالوگ`}
        actions={
          canManage ? (
            <Link href="/admin/products/new" className={btnPrimary}>
              <Plus className="size-4" />
              محصول جدید
            </Link>
          ) : null
        }
      />

      {params.saved === "1" && <Notice kind="success">محصول با موفقیت ذخیره شد.</Notice>}
      {params.deleted === "1" && <Notice kind="success">محصول حذف شد.</Notice>}
      {typeof params.error === "string" && <Notice kind="error">{params.error}</Notice>}

      <form className={`${cardClass} mb-5 flex flex-wrap items-end gap-3`}>
        <label className="min-w-56 flex-1 space-y-1.5">
          <span className="text-xs font-semibold text-muted-foreground">جستجو</span>
          <div className="relative">
            <Search className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <input
              name="q"
              defaultValue={q}
              placeholder="نام، اسلاگ یا کد کالا"
              className={`${inputClass} pr-9`}
            />
          </div>
        </label>
        <label className="w-44 space-y-1.5">
          <span className="text-xs font-semibold text-muted-foreground">وضعیت</span>
          <select name="status" defaultValue={status} className={selectClass}>
            <option value="">همه</option>
            <option value="published">منتشرشده</option>
            <option value="draft">پیش‌نویس</option>
            <option value="archived">بایگانی</option>
          </select>
        </label>
        <button type="submit" className={btnSecondary}>
          اعمال فیلتر
        </button>
      </form>

      <div className={`${cardClass} overflow-x-auto p-0`}>
        <table className="w-full min-w-[760px] text-sm">
          <thead className="border-b border-border/70 bg-muted/40 text-xs text-muted-foreground">
            <tr>
              <th className="px-4 py-3 text-right font-semibold">نام محصول</th>
              <th className="px-4 py-3 text-right font-semibold">کد کالا</th>
              <th className="px-4 py-3 text-right font-semibold">برند</th>
              <th className="px-4 py-3 text-right font-semibold">قیمت</th>
              <th className="px-4 py-3 text-right font-semibold">موجودی</th>
              <th className="px-4 py-3 text-right font-semibold">وضعیت</th>
              <th className="px-4 py-3 text-left font-semibold">عملیات</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/60">
            {rows.length === 0 && (
              <tr>
                <td colSpan={7} className="px-4 py-10 text-center text-muted-foreground">
                  محصولی یافت نشد.
                </td>
              </tr>
            )}
            {rows.map((product) => (
              <tr key={product.id} className="hover:bg-muted/30">
                <td className="px-4 py-3">
                  <div className="flex items-center gap-3">
                    <div className="flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-border/70 bg-muted/60">
                      {product.imageKey ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={product.imageKey}
                          alt={product.imageAlt}
                          loading="lazy"
                          className="size-full object-contain p-1"
                        />
                      ) : (
                        <span className="text-[10px] text-muted-foreground">—</span>
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="font-semibold">{product.name}</p>
                      <p className="mt-0.5 text-[11px] text-muted-foreground" dir="ltr">
                        {product.slug}
                      </p>
                    </div>
                  </div>
                </td>
                <td className="px-4 py-3" dir="ltr">
                  {product.sku}
                </td>
                <td className="px-4 py-3 text-muted-foreground">{product.brandName ?? "—"}</td>
                <td className="px-4 py-3">
                  {product.priceRial != null ? formatToman(product.priceRial) : "تماس بگیرید"}
                </td>
                <td className="px-4 py-3">
                  {product.onHand != null ? toPersianDigits(product.onHand) : "—"}
                </td>
                <td className="px-4 py-3">
                  <StatusBadge status={product.status} />
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center justify-end gap-2">
                    {canManage && (
                      <>
                        <Link href={`/admin/products/${product.id}`} className={btnSecondary}>
                          ویرایش
                        </Link>
                        <form action={deleteProductAction}>
                          <input type="hidden" name="id" value={product.id} />
                          <button type="submit" className={btnDanger}>
                            حذف
                          </button>
                        </form>
                      </>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {totalPages > 1 && (
        <div className="mt-5 flex items-center justify-center gap-2">
          {page > 1 && (
            <Link href={buildHref(page - 1)} className={btnSecondary}>
              صفحه قبل
            </Link>
          )}
          <span className="px-3 text-sm text-muted-foreground">
            صفحه {toPersianDigits(page)} از {toPersianDigits(totalPages)}
          </span>
          {page < totalPages && (
            <Link href={buildHref(page + 1)} className={btnSecondary}>
              صفحه بعد
            </Link>
          )}
        </div>
      )}
    </div>
  );
}
