import { redirect } from "next/navigation";
import Link from "next/link";
import { LockKeyhole, ShieldCheck } from "lucide-react";
import { loginAction } from "@/app/(admin)/admin/actions";
import { getCurrentStaff } from "@/src/lib/admin/auth";
import { btnPrimary, inputClass } from "@/components/admin/ui";
import { siteConfig } from "@/src/lib/site";

export const instant = false;

export const metadata = { title: "ورود به پنل مدیریت" };

export default async function AdminLoginPage(props: PageProps<"/admin/login">) {
  const staff = await getCurrentStaff();
  if (staff) redirect("/admin");
  const params = await props.searchParams;
  const error = typeof params.error === "string" ? params.error : null;

  return (
    <main className="flex min-h-screen items-center justify-center bg-gradient-to-br from-primary via-primary to-primary/85 px-4 py-10">
      <div className="w-full max-w-md rounded-3xl border border-white/10 bg-card p-7 shadow-2xl">
        <div className="mb-6 flex items-center gap-3">
          <span className="flex size-12 items-center justify-center rounded-2xl bg-accent text-foreground">
            <LockKeyhole className="size-6" />
          </span>
          <div>
            <h1 className="text-xl font-black">ورود به پنل مدیریت</h1>
            <p className="text-xs text-muted-foreground">{siteConfig.name}</p>
          </div>
        </div>

        {error && (
          <div className="mb-4 rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">
            {error === "required"
              ? "ایمیل و رمز عبور را وارد کنید."
              : "ایمیل یا رمز عبور نادرست است."}
          </div>
        )}

        <form action={loginAction} className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="email" className="text-sm font-semibold">
              ایمیل
            </label>
            <input
              id="email"
              name="email"
              type="email"
              required
              autoComplete="username"
              dir="ltr"
              className={inputClass}
              placeholder="admin@tasisat.local"
            />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="password" className="text-sm font-semibold">
              رمز عبور
            </label>
            <input
              id="password"
              name="password"
              type="password"
              required
              autoComplete="current-password"
              dir="ltr"
              className={inputClass}
            />
          </div>
          <button type="submit" className={`${btnPrimary} w-full`}>
            <ShieldCheck className="size-4" />
            ورود
          </button>
        </form>

        {process.env.NODE_ENV !== "production" && (
          <p className="mt-5 rounded-xl bg-muted/60 p-3 text-xs leading-6 text-muted-foreground">
            ورود پیش‌فرض توسعه: <span dir="ltr">admin@tasisat.local</span> / رمز:{" "}
            <span dir="ltr">admin1234</span>
          </p>
        )}

        <Link href="/" className="mt-5 block text-center text-xs text-muted-foreground hover:text-accent">
          بازگشت به فروشگاه
        </Link>
      </div>
    </main>
  );
}
