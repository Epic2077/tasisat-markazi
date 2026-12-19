import Link from "next/link";
import type { Route } from "next";
import { Search } from "lucide-react";
import { requireStaff, staffHasPermission } from "@/src/lib/admin/auth";
import { listInventoryMovements, listInventoryVariants } from "@/src/repositories/admin";
import { adjustInventoryAction } from "@/app/(admin)/admin/actions";
import {
  AdminPageHeader,
  btnPrimary,
  btnSecondary,
  cardClass,
  inputClass,
  Notice,
} from "@/components/admin/ui";
import { toPersianDigits } from "@/src/lib/persian";

export const metadata = { title: "مدیریت موجودی" };

const PAGE_SIZE = 25;

const MOVEMENT_LABELS: Record<string, string> = {
  receipt: "ورود کالا",
  adjustment: "تعدیل",
  sale: "فروش",
  reservation: "رزرو",
  release: "آزادسازی",
  return: "مرجوعی",
  correction: "اصلاح",
};

export default async function AdminInventoryPage(props: PageProps<"/admin/inventory">) {
  const staff = await requireStaff("inventory.view");
  const canAdjust = staffHasPermission(staff, "inventory.manage");
  const params = await props.searchParams;
  const q = typeof params.q === "string" ? params.q.trim() : "";
  const page = Math.max(1, Number(params.page) || 1);

  const [{ rows, total }, movements] = await Promise.all([
    listInventoryVariants({ q, page, pageSize: PAGE_SIZE }),
    listInventoryMovements(40),
  ]);
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const buildHref = (target: number) => {
    const search = new URLSearchParams();
    if (q) search.set("q", q);
    if (target > 1) search.set("page", String(target));
    const query = search.toString();
    return `/admin/inventory${query ? `?${query}` : ""}` as Route;
  };

  return (
    <div>
      <AdminPageHeader
        title="موجودی و انبار"
        description={`${toPersianDigits(total)} تنوع کالا — هر تعدیل با ثبت گردش انبار و گزارش فعالیت`}
      />
      {params.adjusted === "1" && <Notice kind="success">موجودی با موفقیت تعدیل شد.</Notice>}
      {typeof params.error === "string" && <Notice kind="error">{params.error}</Notice>}

      <form className={`${cardClass} mb-5 flex flex-wrap items-end gap-3`}>
        <label className="min-w-56 flex-1 space-y-1.5">
          <span className="text-xs font-semibold text-muted-foreground">جستجو</span>
          <div className="relative">
            <Search className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <input name="q" defaultValue={q} placeholder="نام محصول یا SKU" className={`${inputClass} pr-9`} />
          </div>
        </label>
        <button type="submit" className={btnSecondary}>
          جستجو
        </button>
      </form>

      <div className={`${cardClass} overflow-x-auto p-0`}>
        <table className="w-full min-w-[880px] text-sm">
          <thead className="border-b border-border/70 bg-muted/40 text-xs text-muted-foreground">
            <tr>
              <th className="px-4 py-3 text-right font-semibold">محصول / SKU</th>
              <th className="px-4 py-3 text-right font-semibold">موجودی</th>
              <th className="px-4 py-3 text-right font-semibold">رزرو</th>
              <th className="px-4 py-3 text-right font-semibold">آستانه</th>
              {canAdjust && <th className="px-4 py-3 text-right font-semibold">تعدیل</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-border/60">
            {rows.map((row) => {
              const available = (row.onHand ?? 0) - (row.reserved ?? 0);
              return (
                <tr key={row.variantId} className="align-top hover:bg-muted/30">
                  <td className="px-4 py-3">
                    <Link href={`/admin/products/${row.productId}`} className="font-semibold hover:text-accent">
                      {row.productName}
                    </Link>
                    <p className="mt-0.5 text-[11px] text-muted-foreground" dir="ltr">
                      {row.variantSku}
                    </p>
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={
                        available <= 0
                          ? "font-bold text-destructive"
                          : available <= (row.lowStockThreshold ?? 0)
                            ? "font-bold text-amber-600"
                            : "font-semibold"
                      }
                    >
                      {toPersianDigits(row.onHand ?? 0)}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">{toPersianDigits(row.reserved ?? 0)}</td>
                  <td className="px-4 py-3 text-muted-foreground">{toPersianDigits(row.lowStockThreshold ?? 0)}</td>
                  {canAdjust && (
                    <td className="px-4 py-3">
                      <form action={adjustInventoryAction} className="flex flex-wrap items-center gap-2">
                        <input type="hidden" name="variantId" value={row.variantId} />
                        <input
                          name="delta"
                          type="number"
                          required
                          placeholder="±تعداد"
                          className="h-9 w-24 rounded-lg border border-border bg-background px-2 text-xs"
                        />
                        <select
                          name="type"
                          defaultValue="adjustment"
                          className="h-9 rounded-lg border border-border bg-background px-2 text-xs"
                        >
                          <option value="adjustment">تعدیل</option>
                          <option value="receipt">ورود کالا</option>
                          <option value="return">مرجوعی</option>
                          <option value="correction">اصلاح</option>
                        </select>
                        <input
                          name="reason"
                          placeholder="دلیل"
                          className="h-9 w-32 rounded-lg border border-border bg-background px-2 text-xs"
                        />
                        <button type="submit" className={`${btnPrimary} h-9 px-3 text-xs`}>
                          ثبت
                        </button>
                      </form>
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {totalPages > 1 && (
        <div className="mt-4 flex items-center justify-center gap-2">
          {page > 1 && (
            <Link href={buildHref(page - 1)} className={btnSecondary}>
              قبلی
            </Link>
          )}
          <span className="text-sm text-muted-foreground">
            صفحه {toPersianDigits(page)} از {toPersianDigits(totalPages)}
          </span>
          {page < totalPages && (
            <Link href={buildHref(page + 1)} className={btnSecondary}>
              بعدی
            </Link>
          )}
        </div>
      )}

      <section className="mt-8">
        <h2 className="mb-3 text-lg font-bold">آخرین گردش‌های انبار</h2>
        <div className={`${cardClass} overflow-x-auto p-0`}>
          <table className="w-full min-w-[720px] text-sm">
            <thead className="border-b border-border/70 bg-muted/40 text-xs text-muted-foreground">
              <tr>
                <th className="px-4 py-3 text-right font-semibold">محصول</th>
                <th className="px-4 py-3 text-right font-semibold">نوع</th>
                <th className="px-4 py-3 text-right font-semibold">تغییر</th>
                <th className="px-4 py-3 text-right font-semibold">دلیل</th>
                <th className="px-4 py-3 text-right font-semibold">کاربر</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {movements.map((movement) => (
                <tr key={movement.id}>
                  <td className="px-4 py-3">
                    {movement.productName}
                    <span className="ms-2 text-[11px] text-muted-foreground" dir="ltr">
                      {movement.variantSku}
                    </span>
                  </td>
                  <td className="px-4 py-3">{MOVEMENT_LABELS[movement.type] ?? movement.type}</td>
                  <td className={`px-4 py-3 font-bold ${movement.delta > 0 ? "text-emerald-600" : "text-destructive"}`}>
                    {movement.delta > 0 ? "+" : ""}
                    {toPersianDigits(movement.delta)}
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">{movement.reason ?? "—"}</td>
                  <td className="px-4 py-3 text-muted-foreground">{movement.operatorName ?? "سیستم"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
