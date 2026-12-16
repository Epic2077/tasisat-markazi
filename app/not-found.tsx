import Link from "next/link";
import { toPersianDigits } from "@/src/lib/persian";

export default function NotFound() {
  return (
    <main className="mx-auto flex max-w-2xl flex-col items-center gap-4 px-4 py-24 text-center">
      <p className="text-6xl font-black text-accent">{toPersianDigits(404)}</p>
      <h1 className="text-2xl font-bold">صفحه مورد نظر پیدا نشد</h1>
      <p className="text-muted-foreground">
        ممکن است آدرس تغییر کرده باشد یا محصول حذف شده باشد.
      </p>
      <div className="flex flex-wrap justify-center gap-3 pt-2">
        <Link
          href="/"
          className="rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground hover:bg-primary/80"
        >
          بازگشت به صفحه اصلی
        </Link>
        <Link
          href="/products"
          className="rounded-xl border border-border px-5 py-2.5 text-sm font-semibold hover:bg-muted"
        >
          مشاهده محصولات
        </Link>
      </div>
    </main>
  );
}
