import Link from "next/link";
import type { Route } from "next";
import { requireStaff } from "@/src/lib/admin/auth";
import { listActivityLogs } from "@/src/repositories/admin";
import {
  AdminPageHeader,
  btnSecondary,
  cardClass,
  selectClass,
} from "@/components/admin/ui";
import { toPersianDigits } from "@/src/lib/persian";

export const metadata = { title: "گزارش فعالیت‌ها" };

const PAGE_SIZE = 30;
const ENTITY_TYPES = [
  "product",
  "category",
  "brand",
  "attribute",
  "inventory",
  "media",
  "page",
  "homepage_block",
  "menu_item",
  "blog_post",
  "blog_category",
  "redirect",
  "staff",
];

export default async function AdminAuditPage(props: PageProps<"/admin/audit">) {
  await requireStaff("audit.view");
  const params = await props.searchParams;
  const entityType = typeof params.entityType === "string" ? params.entityType : "";
  const page = Math.max(1, Number(params.page) || 1);

  const { rows, total } = await listActivityLogs({
    page,
    pageSize: PAGE_SIZE,
    entityType: entityType || undefined,
  });
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const buildHref = (target: number) => {
    const search = new URLSearchParams();
    if (entityType) search.set("entityType", entityType);
    if (target > 1) search.set("page", String(target));
    const query = search.toString();
    return `/admin/audit${query ? `?${query}` : ""}` as Route;
  };

  return (
    <div>
      <AdminPageHeader
        title="گزارش فعالیت‌ها"
        description={`${toPersianDigits(total)} رویداد ثبت‌شده (فقط افزودنی)`}
      />

      <form className={`${cardClass} mb-5 flex flex-wrap items-end gap-3`}>
        <label className="w-56 space-y-1.5">
          <span className="text-xs font-semibold text-muted-foreground">نوع موجودیت</span>
          <select name="entityType" defaultValue={entityType} className={selectClass}>
            <option value="">همه</option>
            {ENTITY_TYPES.map((type) => (
              <option key={type} value={type}>
                {type}
              </option>
            ))}
          </select>
        </label>
        <button type="submit" className={btnSecondary}>
          اعمال فیلتر
        </button>
      </form>

      <div className={`${cardClass} overflow-x-auto p-0`}>
        <table className="w-full min-w-[820px] text-sm">
          <thead className="border-b border-border/70 bg-muted/40 text-xs text-muted-foreground">
            <tr>
              <th className="px-4 py-3 text-right font-semibold">زمان</th>
              <th className="px-4 py-3 text-right font-semibold">کاربر</th>
              <th className="px-4 py-3 text-right font-semibold">عملیات</th>
              <th className="px-4 py-3 text-right font-semibold">توضیح</th>
              <th className="px-4 py-3 text-right font-semibold">موجودیت</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/60">
            {rows.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-10 text-center text-muted-foreground">
                  رویدادی ثبت نشده است.
                </td>
              </tr>
            )}
            {rows.map((log) => (
              <tr key={log.id} className="align-top">
                <td className="whitespace-nowrap px-4 py-3 text-xs text-muted-foreground">
                  {new Intl.DateTimeFormat("fa-IR", {
                    dateStyle: "short",
                    timeStyle: "medium",
                  }).format(log.createdAt)}
                </td>
                <td className="px-4 py-3">{log.actorName ?? "سیستم"}</td>
                <td className="px-4 py-3">
                  <code dir="ltr" className="rounded bg-muted px-1.5 py-0.5 text-xs">
                    {log.action}
                  </code>
                </td>
                <td className="px-4 py-3">
                  <p>{log.summary ?? "—"}</p>
                  {log.ip && (
                    <p className="mt-0.5 text-[11px] text-muted-foreground" dir="ltr">
                      {log.ip}
                    </p>
                  )}
                </td>
                <td className="px-4 py-3 text-xs text-muted-foreground" dir="ltr">
                  {log.entityType}
                  {log.entityId ? `:${log.entityId.slice(0, 8)}` : ""}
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
    </div>
  );
}
