import Link from "next/link";
import { Clock, ShieldCheck, Truck } from "lucide-react";
import { siteConfig } from "@/src/lib/site";
import { toPersianDigits } from "@/src/lib/persian";
import type { NavCategory } from "@/src/services/catalog";

export default function Footer({ categories }: { categories: NavCategory[] }) {
  return (
    <footer className="mt-16 bg-secondary-foreground text-secondary">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 text-sm md:grid-cols-4">
        <div className="space-y-3">
          <h2 className="text-lg font-bold text-white">{siteConfig.name}</h2>
          <p className="leading-6 text-secondary/80">{siteConfig.description}</p>
          <a
            href={`tel:${siteConfig.phone}`}
            className="inline-block font-semibold text-accent"
          >
            {toPersianDigits(siteConfig.phone)}
          </a>
        </div>

        <div>
          <h3 className="mb-3 font-bold text-white">دسترسی سریع</h3>
          <ul className="space-y-2 text-secondary/80">
            <li><Link href="/" className="hover:text-accent">صفحه اصلی</Link></li>
            <li><Link href="/products" className="hover:text-accent">همه محصولات</Link></li>
            <li><Link href="/offers" className="hover:text-accent">پیشنهاد ویژه</Link></li>
            <li><Link href="/blog" className="hover:text-accent">مجله و راهنما</Link></li>
            <li><Link href="/about" className="hover:text-accent">درباره ما</Link></li>
            <li><Link href="/contact" className="hover:text-accent">تماس با ما</Link></li>
          </ul>
        </div>

        <div>
          <h3 className="mb-3 font-bold text-white">دسته‌بندی‌ها</h3>
          <ul className="space-y-2 text-secondary/80">
            {categories.map((category) => (
              <li key={category.slug}>
                <Link
                  href={`/categories/${category.slug}`}
                  className="hover:text-accent"
                >
                  {category.name}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h3 className="mb-3 font-bold text-white">چرا تاسیسات مرکزی؟</h3>
          <ul className="space-y-3 text-secondary/80">
            <li className="flex items-center gap-2">
              <Truck className="size-4 text-accent" />
              ارسال سریع به سراسر کشور
            </li>
            <li className="flex items-center gap-2">
              <ShieldCheck className="size-4 text-accent" />
              ضمانت اصالت و گارانتی شرکتی
            </li>
            <li className="flex items-center gap-2">
              <Clock className="size-4 text-accent" />
              پشتیبانی {toPersianDigits(24)} ساعته
            </li>
          </ul>
        </div>
      </div>
      <div className="border-t border-secondary/20 py-4 text-center text-xs text-secondary/70">
        © {toPersianDigits(1404)} {siteConfig.name} — تمامی حقوق محفوظ است.
      </div>
    </footer>
  );
}
