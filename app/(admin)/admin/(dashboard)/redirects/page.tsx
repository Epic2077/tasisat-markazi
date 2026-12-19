import { Plus, Save } from "lucide-react";
import { requireStaff } from "@/src/lib/admin/auth";
import { listAdminRedirects } from "@/src/repositories/admin";
import { deleteRedirectAction, saveRedirectAction } from "@/app/(admin)/admin/actions";
import {
  AdminPageHeader,
  btnDanger,
  btnPrimary,
  cardClass,
  inputClass,
  Notice,
  selectClass,
} from "@/components/admin/ui";

export const metadata = { title: "مدیریت ریدایرکت‌ها" };

export default async function AdminRedirectsPage(props: PageProps<"/admin/redirects">) {
  await requireStaff("redirects.manage");
  const redirects = await listAdminRedirects();
  const params = await props.searchParams;

  return (
    <div>
      <AdminPageHeader
        title="ریدایرکت‌ها"
        description="مدیریت مسیرهای قدیمی و انتقال دائمی/موقت یا پاسخ 410"
      />
      {params.saved === "1" && <Notice kind="success">ریدایرکت ذخیره شد.</Notice>}
      {params.deleted === "1" && <Notice kind="success">ریدایرکت حذف شد.</Notice>}
      {typeof params.error === "string" && <Notice kind="error">{params.error}</Notice>}

      <div className="space-y-3">
        {redirects.map((redirect) => (
          <form
            key={redirect.id}
            action={saveRedirectAction}
            className={`${cardClass} grid gap-3 md:grid-cols-12 md:items-end`}
          >
            <input type="hidden" name="id" value={redirect.id} />
            <label className="space-y-1.5 md:col-span-4">
              <span className="text-xs font-semibold text-muted-foreground">از مسیر</span>
              <input name="fromPath" required defaultValue={redirect.fromPath} dir="ltr" className={inputClass} />
            </label>
            <label className="space-y-1.5 md:col-span-4">
              <span className="text-xs font-semibold text-muted-foreground">به مسیر</span>
              <input
                name="toPath"
                defaultValue={redirect.toPath ?? ""}
                dir="ltr"
                disabled={redirect.status === "410"}
                className={inputClass}
              />
            </label>
            <label className="space-y-1.5 md:col-span-2">
              <span className="text-xs font-semibold text-muted-foreground">کد وضعیت</span>
              <select name="status" defaultValue={redirect.status} className={selectClass}>
                <option value="301">301 دائمی</option>
                <option value="302">302 موقت</option>
                <option value="410">410 حذف‌شده</option>
              </select>
            </label>
            <label className="space-y-1.5 md:col-span-2">
              <span className="text-xs font-semibold text-muted-foreground">یادداشت</span>
              <input name="notes" defaultValue={redirect.notes ?? ""} className={inputClass} />
            </label>
            <div className="flex items-center gap-2 md:col-span-12">
              <button type="submit" className={btnPrimary}>
                <Save className="size-4" />
                ذخیره
              </button>
            </div>
          </form>
        ))}
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        {redirects.map((redirect) => (
          <form key={`delete-${redirect.id}`} action={deleteRedirectAction}>
            <input type="hidden" name="id" value={redirect.id} />
            <button type="submit" className={btnDanger}>
              حذف {redirect.fromPath}
            </button>
          </form>
        ))}
      </div>

      <form action={saveRedirectAction} className={`${cardClass} mt-8 grid gap-3 md:grid-cols-12 md:items-end`}>
        <h2 className="flex items-center gap-2 text-base font-bold md:col-span-12">
          <Plus className="size-4 text-accent" />
          افزودن ریدایرکت
        </h2>
        <label className="space-y-1.5 md:col-span-4">
          <span className="text-xs font-semibold text-muted-foreground">از مسیر</span>
          <input name="fromPath" required dir="ltr" placeholder="/old-page" className={inputClass} />
        </label>
        <label className="space-y-1.5 md:col-span-4">
          <span className="text-xs font-semibold text-muted-foreground">به مسیر</span>
          <input name="toPath" dir="ltr" placeholder="/pages/new-page" className={inputClass} />
        </label>
        <label className="space-y-1.5 md:col-span-2">
          <span className="text-xs font-semibold text-muted-foreground">کد وضعیت</span>
          <select name="status" defaultValue="301" className={selectClass}>
            <option value="301">301 دائمی</option>
            <option value="302">302 موقت</option>
            <option value="410">410 حذف‌شده</option>
          </select>
        </label>
        <label className="space-y-1.5 md:col-span-2">
          <span className="text-xs font-semibold text-muted-foreground">یادداشت</span>
          <input name="notes" className={inputClass} />
        </label>
        <div className="md:col-span-12">
          <button type="submit" className={btnPrimary}>
            <Plus className="size-4" />
            افزودن
          </button>
        </div>
      </form>
    </div>
  );
}
