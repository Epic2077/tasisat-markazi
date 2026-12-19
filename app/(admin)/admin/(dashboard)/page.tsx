import Link from "next/link";
import type { Route } from "next";
import {
  Activity,
  BookOpen,
  Database,
  FileText,
  FolderTree,
  Image as ImageIcon,
  Package,
  SearchX,
  Tags,
  TriangleAlert,
} from "lucide-react";
import { requireStaff } from "@/src/lib/admin/auth";
import { getDashboardStats } from "@/src/repositories/admin";
import { AdminPageHeader, cardClass, Notice } from "@/components/admin/ui";
import { toPersianDigits } from "@/src/lib/persian";

export const metadata = { title: "داشبورد مدیریت" };

function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  href,
}: {
  label: string;
  value: number | string;
  hint?: string;
  icon: React.ComponentType<{ className?: string }>;
  href?: Route;
}) {
  const content = (
    <div className={`${cardClass} h-full transition hover:border-accent/50 hover:shadow-md`}>
      <div className="flex items-center justify-between">
        <span className="flex size-10 items-center justify-center rounded-xl bg-accent/15 text-accent">
          <Icon className="size-5" />
        </span>
        {hint && <span className="text-[11px] text-muted-foreground">{hint}</span>}
      </div>
      <p className="mt-4 text-2xl font-black">{toPersianDigits(value)}</p>
      <p className="mt-1 text-sm text-muted-foreground">{label}</p>
    </div>
  );
  return href ? <Link href={href}>{content}</Link> : content;
}

export default async function AdminDashboardPage(props: PageProps<"/admin">) {
  await requireStaff("dashboard.view");
  const stats = await getDashboardStats();
  const params = await props.searchParams;
  const denied = params.denied === "1";

  return (
    <div>
      <AdminPageHeader
        title="داشبورد مدیریت"
        description="نمای کلی وضعیت کاتالوگ، محتوا و فعالیت‌های اخیر"
      />

      {denied && (
        <Notice kind="error">شما به این بخش دسترسی ندارید.</Notice>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="محصولات"
          value={stats.products.total}
          hint={`${toPersianDigits(stats.products.published)} منتشرشده`}
          icon={Package}
          href="/admin/products"
        />
        <StatCard label="دسته‌بندی‌ها" value={stats.categories} icon={FolderTree} href="/admin/categories" />
        <StatCard label="برندها" value={stats.brands} icon={Tags} href="/admin/brands" />
        <StatCard label="صفحات" value={stats.pages} icon={FileText} href="/admin/pages" />
        <StatCard label="نوشته‌های بلاگ" value={stats.posts} icon={BookOpen} href="/admin/blog" />
        <StatCard label="فایل‌های رسانه" value={stats.media} icon={ImageIcon} href="/admin/media" />
        <StatCard
          label="تنوع‌های کالا"
          value={stats.variants.variants}
          hint={`${toPersianDigits(stats.variants.outOfStock)} ناموجود`}
          icon={Database}
          href="/admin/inventory"
        />
        <StatCard
          label="جستجوهای بی‌نتیجه"
          value={stats.searchMisses}
          hint="فرصت تولید محتوا"
          icon={SearchX}
        />
      </div>

      {(stats.variants.lowStock > 0 || stats.variants.outOfStock > 0) && (
        <div className="mt-5 flex flex-wrap items-center gap-3 rounded-2xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          <TriangleAlert className="size-5" />
          {toPersianDigits(stats.variants.lowStock)} تنوع کم‌موجود و{" "}
          {toPersianDigits(stats.variants.outOfStock)} تنوع ناموجود نیاز به بررسی دارند.
          <Link href="/admin/inventory" className="font-bold underline">
            مدیریت موجودی
          </Link>
        </div>
      )}

      <section className="mt-8">
        <h2 className="mb-3 flex items-center gap-2 text-lg font-bold">
          <Activity className="size-5 text-accent" />
          فعالیت‌های اخیر
        </h2>
        {stats.recentActivity.length === 0 ? (
          <div className={`${cardClass} text-sm text-muted-foreground`}>
            هنوز فعالیتی ثبت نشده است.
          </div>
        ) : (
          <ul className="space-y-2">
            {stats.recentActivity.map((log) => (
              <li
                key={log.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border/70 bg-card px-4 py-3 text-sm"
              >
                <div>
                  <span className="font-semibold">{log.summary ?? log.action}</span>
                  <span className="ms-2 text-xs text-muted-foreground">{log.actorName ?? "سیستم"}</span>
                </div>
                <span className="text-xs text-muted-foreground">
                  {toPersianDigits(
                    new Intl.DateTimeFormat("fa-IR", {
                      dateStyle: "short",
                      timeStyle: "short",
                    }).format(log.createdAt),
                  )}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
