import Link from "next/link";
import type { Route } from "next";
import {
  Activity,
  BookOpen,
  Database,
  ExternalLink,
  FileText,
  FolderTree,
  Home,
  Image as ImageIcon,
  LayoutTemplate,
  LogOut,
  Menu as MenuIcon,
  Package,
  Settings2,
  SlidersHorizontal,
  Tags,
  Users,
} from "lucide-react";
import type { StaffUser } from "@/src/lib/admin/auth";
import { logoutAction } from "@/app/(admin)/admin/actions";

const navGroups: {
  title: string;
  items: {
    href: string;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    permissions: string[];
  }[];
}[] = [
  {
    title: "نمای کلی",
    items: [{ href: "/admin", label: "داشبورد", icon: Home, permissions: ["dashboard.view"] }],
  },
  {
    title: "کاتالوگ",
    items: [
      { href: "/admin/products", label: "محصولات", icon: Package, permissions: ["products.view", "products.manage"] },
      { href: "/admin/categories", label: "دسته‌بندی‌ها", icon: FolderTree, permissions: ["categories.manage"] },
      { href: "/admin/brands", label: "برندها", icon: Tags, permissions: ["brands.manage"] },
      { href: "/admin/attributes", label: "ویژگی‌ها", icon: SlidersHorizontal, permissions: ["attributes.manage"] },
      { href: "/admin/inventory", label: "موجودی و انبار", icon: Database, permissions: ["inventory.view", "inventory.manage"] },
      { href: "/admin/media", label: "کتابخانه رسانه", icon: ImageIcon, permissions: ["media.manage"] },
    ],
  },
  {
    title: "محتوا",
    items: [
      { href: "/admin/pages", label: "صفحات", icon: FileText, permissions: ["pages.manage"] },
      { href: "/admin/homepage", label: "صفحه اصلی", icon: LayoutTemplate, permissions: ["homepage.manage"] },
      { href: "/admin/menus", label: "منوها", icon: MenuIcon, permissions: ["menus.manage"] },
      { href: "/admin/blog", label: "مجله و بلاگ", icon: BookOpen, permissions: ["blog.manage"] },
    ],
  },
  {
    title: "سئو و سیستم",
    items: [
      { href: "/admin/redirects", label: "ریدایرکت‌ها", icon: ExternalLink, permissions: ["redirects.manage"] },
      { href: "/admin/staff", label: "کارکنان و نقش‌ها", icon: Users, permissions: ["staff.manage"] },
      { href: "/admin/audit", label: "گزارش فعالیت", icon: Activity, permissions: ["audit.view"] },
    ],
  },
];

export default function AdminSidebar({ staff }: { staff: StaffUser }) {
  const has = (permissions: string[]) =>
    permissions.some((permission) => staff.permissions.includes(permission));

  return (
    <aside className="flex w-full shrink-0 flex-col border-border/70 bg-card lg:sticky lg:top-0 lg:h-screen lg:w-64 lg:border-l">
      <div className="flex items-center gap-2 border-b border-border/70 px-4 py-4">
        <span className="flex size-9 items-center justify-center rounded-xl bg-accent text-foreground">
          <Settings2 className="size-5" />
        </span>
        <div>
          <p className="text-sm font-black">پنل مدیریت</p>
          <p className="text-[11px] text-muted-foreground">تاسیسات مرکزی</p>
        </div>
      </div>

      <nav className="flex-1 space-y-5 overflow-y-auto p-3">
        {navGroups.map((group) => {
          const items = group.items.filter((item) => has(item.permissions));
          if (items.length === 0) return null;
          return (
            <div key={group.title}>
              <p className="mb-2 px-3 text-[11px] font-bold text-muted-foreground">{group.title}</p>
              <ul className="space-y-1">
                {items.map((item) => {
                  const Icon = item.icon;
                  return (
                    <li key={item.href}>
                      <Link
                        href={item.href as Route}
                        className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                      >
                        <Icon className="size-4 shrink-0" />
                        {item.label}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}
      </nav>

      <div className="space-y-2 border-t border-border/70 p-3">
        <Link
          href="/"
          className="flex items-center gap-2 rounded-xl px-3 py-2 text-xs text-muted-foreground hover:bg-muted hover:text-foreground"
        >
          مشاهده فروشگاه
        </Link>
        <div className="rounded-xl bg-muted/60 px-3 py-2">
          <p className="truncate text-sm font-semibold">{staff.fullName}</p>
          <p className="truncate text-[11px] text-muted-foreground">{staff.email ?? staff.phone ?? ""}</p>
          <div className="mt-1 flex flex-wrap gap-1">
            {staff.roles.map((role) => (
              <span key={role} className="rounded-full bg-card px-2 py-0.5 text-[10px] text-muted-foreground">
                {role}
              </span>
            ))}
          </div>
        </div>
        <form action={logoutAction}>
          <button
            type="submit"
            className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs text-destructive hover:bg-destructive/10"
          >
            <LogOut className="size-4" />
            خروج از حساب
          </button>
        </form>
      </div>
    </aside>
  );
}
