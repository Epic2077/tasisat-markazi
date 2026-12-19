import Link from "next/link";
import { Clock, ShieldCheck, Truck } from "lucide-react";
import { siteConfig } from "@/src/lib/site";
import { toPersianDigits } from "@/src/lib/persian";
import type { NavCategory } from "@/src/services/catalog";
import type { MenuLink } from "@/src/services/content";
import type { AppRoute } from "@/src/lib/routes";

const DEFAULT_LINKS: MenuLink[] = [
  { id: "home", label: "صفحه اصلی", href: "/" },
  { id: "products", label: "همه محصولات", href: "/products" },
  { id: "offers", label: "پیشنهاد ویژه", href: "/offers" },
  { id: "blog", label: "مجله و راهنما", href: "/blog" },
  { id: "about", label: "درباره ما", href: "/about" },
  { id: "contact", label: "تماس با ما", href: "/contact" },
];

export default function Footer({
  categories,
  links = DEFAULT_LINKS,
}: {
  categories: NavCategory[];
  links?: MenuLink[];
}) {
  const resolvedLinks = links.length > 0 ? links : DEFAULT_LINKS;
  return (
    <footer className="mt-16 bg-secondary-foreground text-secondary">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 text-sm sm:grid-cols-2 md:grid-cols-4">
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
            {resolvedLinks.map((link) => (
              <li key={link.id}>
                <Link href={link.href as AppRoute} className="hover:text-accent">
                  {link.label}
                </Link>
              </li>
            ))}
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
