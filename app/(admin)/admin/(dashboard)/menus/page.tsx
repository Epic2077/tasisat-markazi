import { Plus, Save } from "lucide-react";
import { requireStaff } from "@/src/lib/admin/auth";
import { listAllMenus, listMenuItems } from "@/src/repositories/content";
import { ensureMenu } from "@/src/services/admin";
import { deleteMenuItemAction, saveMenuItemAction } from "@/app/(admin)/admin/actions";
import {
  AdminPageHeader,
  btnDanger,
  btnPrimary,
  cardClass,
  inputClass,
  Notice,
} from "@/components/admin/ui";

export const metadata = { title: "مدیریت منوها" };

export default async function AdminMenusPage(props: PageProps<"/admin/menus">) {
  await requireStaff("menus.manage");
  await Promise.all([
    ensureMenu("header", "منوی اصلی هدر"),
    ensureMenu("footer", "لینک‌های سریع فوتر"),
  ]);
  const menus = await listAllMenus();
  const itemsByMenu = await Promise.all(menus.map((menu) => listMenuItems(menu.id)));
  const params = await props.searchParams;

  return (
    <div>
      <AdminPageHeader
        title="منوها"
        description="مدیریت لینک‌های هدر و فوتر فروشگاه (لینک #categories جایگزین دکمه محصولات با مگامنو می‌شود)"
      />
      {params.saved === "1" && <Notice kind="success">منو ذخیره شد.</Notice>}
      {params.deleted === "1" && <Notice kind="success">آیتم منو حذف شد.</Notice>}
      {typeof params.error === "string" && <Notice kind="error">{params.error}</Notice>}

      <div className="space-y-6">
        {menus.map((menu, menuIndex) => (
          <section key={menu.id} className={cardClass}>
            <h2 className="mb-1 text-base font-bold">{menu.name}</h2>
            <p className="mb-4 text-xs text-muted-foreground" dir="ltr">
              {menu.key}
            </p>

            <div className="space-y-3">
              {itemsByMenu[menuIndex].map((item) => (
                <form
                  key={item.id}
                  action={saveMenuItemAction}
                  className="grid gap-3 rounded-xl border border-border/70 p-3 md:grid-cols-12 md:items-center"
                >
                  <input type="hidden" name="id" value={item.id} />
                  <label className="md:col-span-3">
                    <input
                      name="label"
                      required
                      defaultValue={item.label}
                      placeholder="عنوان"
                      className={inputClass}
                    />
                  </label>
                  <label className="md:col-span-4">
                    <input
                      name="href"
                      required
                      defaultValue={item.href}
                      dir="ltr"
                      placeholder="/about"
                      className={inputClass}
                    />
                  </label>
                  <label className="md:col-span-1">
                    <input
                      name="sortOrder"
                      type="number"
                      defaultValue={item.sortOrder}
                      className={inputClass}
                    />
                  </label>
                  <label className="flex items-center gap-2 text-sm md:col-span-1">
                    <input
                      type="checkbox"
                      name="isActive"
                      value="1"
                      defaultChecked={item.isActive}
                      className="size-4 accent-[var(--accent)]"
                    />
                    فعال
                  </label>
                  <div className="flex items-center gap-2 md:col-span-3 md:justify-end">
                    <button type="submit" className={btnPrimary}>
                      <Save className="size-4" />
                      ذخیره
                    </button>
                  </div>
                </form>
              ))}
            </div>

            <div className="mt-3 flex flex-wrap gap-2">
              {itemsByMenu[menuIndex].map((item) => (
                <form key={`del-${item.id}`} action={deleteMenuItemAction}>
                  <input type="hidden" name="id" value={item.id} />
                  <button type="submit" className={btnDanger}>
                    حذف «{item.label}»
                  </button>
                </form>
              ))}
            </div>

            <form
              action={saveMenuItemAction}
              className="mt-5 grid gap-3 border-t border-border/60 pt-4 md:grid-cols-12 md:items-end"
            >
              <input type="hidden" name="menuId" value={menu.id} />
              <label className="space-y-1.5 md:col-span-3">
                <span className="text-xs font-semibold text-muted-foreground">عنوان آیتم جدید</span>
                <input name="label" required className={inputClass} />
              </label>
              <label className="space-y-1.5 md:col-span-4">
                <span className="text-xs font-semibold text-muted-foreground">لینک</span>
                <input name="href" required dir="ltr" placeholder="/blog" className={inputClass} />
              </label>
              <label className="space-y-1.5 md:col-span-1">
                <span className="text-xs font-semibold text-muted-foreground">ترتیب</span>
                <input
                  name="sortOrder"
                  type="number"
                  defaultValue={itemsByMenu[menuIndex].length}
                  className={inputClass}
                />
              </label>
              <label className="flex items-center gap-2 pb-2 text-sm md:col-span-1">
                <input
                  type="checkbox"
                  name="isActive"
                  value="1"
                  defaultChecked
                  className="size-4 accent-[var(--accent)]"
                />
                فعال
              </label>
              <div className="md:col-span-3">
                <button type="submit" className={btnPrimary}>
                  <Plus className="size-4" />
                  افزودن آیتم
                </button>
              </div>
            </form>
          </section>
        ))}
      </div>
    </div>
  );
}
