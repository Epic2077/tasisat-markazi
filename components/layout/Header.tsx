import Link from "next/link";
import { Phone, ShoppingCart, User } from "lucide-react";
import Logo from "../shared/Logo";
import SearchBox from "../shared/SearchBox";
import { toPersianDigits } from "@/src/lib/persian";
import { siteConfig } from "@/src/lib/site";

export default function Header() {
  return (
    <header className="flex w-full items-center justify-between gap-4 bg-secondary-foreground px-4 py-2 text-secondary md:px-10 md:py-3">
      <div className="flex items-center gap-5">
        <Link href="/" aria-label="صفحه اصلی تاسیسات مرکزی" className="shrink-0">
          <Logo width={52} height={52} />
        </Link>
        <a
          href={`tel:${siteConfig.phone}`}
          className="hidden items-center gap-2 text-sm transition-colors hover:text-accent lg:flex"
        >
          <Phone className="size-4" />
          <span>{toPersianDigits(siteConfig.phone)}</span>
        </a>
        <div className="hidden h-6 w-0.5 bg-secondary/30 lg:block" />
        <p className="hidden text-sm lg:block">
          پشتیبانی {toPersianDigits(24)} ساعته
        </p>
      </div>

      <div className="flex-1 md:max-w-xl">
        <SearchBox className="h-9 border-transparent bg-secondary px-3 text-secondary-foreground shadow-inner" />
      </div>

      <div className="flex items-center gap-3 md:gap-5">
        <span className="hidden text-sm md:inline">ورود / ثبت نام</span>
        <User className="hidden transition-colors hover:text-accent md:block" aria-label="حساب کاربری" />
        <ShoppingCart className="transition-colors hover:text-accent" aria-label="سبد خرید" />
      </div>
    </header>
  );
}
