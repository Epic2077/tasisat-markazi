import Link from "next/link";
import {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuTrigger,
  navigationMenuTriggerStyle,
} from "../ui/navigation-menu";
import {
  DesktopCategoriesMenu,
  MobileCategoriesMenu,
} from "./CategoriesMegaMenu";
import type { NavMenuCategory } from "@/src/services/catalog";

export default function Navigation({ menu }: { menu: NavMenuCategory[] }) {
  return (
    <nav aria-label="منوی اصلی" className="border-b border-border/60 bg-[#FBF9F8]">
      <div className="mx-auto max-w-7xl px-4">
        <NavigationMenu className="hidden h-16 min-w-full md:flex">
          <NavigationMenuList className="gap-6">
            <NavigationMenuItem>
              <NavigationMenuLink
                className={
                  navigationMenuTriggerStyle() +
                  "border-b-2 border-accent text-accent"
                }
                render={
                  <Link className="text-accent" href="/">
                    صفحه اصلی
                  </Link>
                }
              />
            </NavigationMenuItem>
            <NavigationMenuItem>
              <NavigationMenuTrigger className="gap-2">
                محصولات
              </NavigationMenuTrigger>
              <NavigationMenuContent>
                <DesktopCategoriesMenu menu={menu} />
              </NavigationMenuContent>
            </NavigationMenuItem>
            <NavigationMenuItem>
              <NavigationMenuLink
                className={navigationMenuTriggerStyle()}
                render={<Link href="/products">همه محصولات</Link>}
              />
            </NavigationMenuItem>
            <NavigationMenuItem>
              <NavigationMenuLink
                className={navigationMenuTriggerStyle()}
                render={<Link href="/offers">پیشنهاد ویژه</Link>}
              />
            </NavigationMenuItem>
            <NavigationMenuItem>
              <NavigationMenuLink
                className={navigationMenuTriggerStyle()}
                render={<Link href="/blog">مجله و راهنما</Link>}
              />
            </NavigationMenuItem>
            <NavigationMenuItem>
              <NavigationMenuLink
                className={navigationMenuTriggerStyle()}
                render={<Link href="/about">درباره ما</Link>}
              />
            </NavigationMenuItem>
            <NavigationMenuItem>
              <NavigationMenuLink
                className={navigationMenuTriggerStyle()}
                render={<Link href="/contact">تماس با ما</Link>}
              />
            </NavigationMenuItem>
          </NavigationMenuList>
        </NavigationMenu>

        <div className="space-y-2 py-2 md:hidden">
          <details className="group rounded-lg border border-border/70 bg-card">
            <summary className="flex cursor-pointer list-none items-center justify-between px-3 py-2 text-sm font-semibold">
              <span>دسته‌بندی محصولات</span>
              <span className="text-xs text-muted-foreground group-open:hidden">
                باز کردن
              </span>
              <span className="hidden text-xs text-muted-foreground group-open:inline">
                بستن
              </span>
            </summary>
            <div className="border-t border-border/60 p-2">
              <MobileCategoriesMenu menu={menu} />
            </div>
          </details>

          <div className="flex items-center gap-4 overflow-x-auto pb-1 text-sm">
            <Link href="/" className="whitespace-nowrap font-semibold text-accent">
              صفحه اصلی
            </Link>
            <Link
              href="/products"
              className="whitespace-nowrap text-muted-foreground hover:text-accent"
            >
              همه محصولات
            </Link>
            <Link
              href="/offers"
              className="whitespace-nowrap text-muted-foreground hover:text-accent"
            >
              پیشنهاد ویژه
            </Link>
            <Link
              href="/blog"
              className="whitespace-nowrap text-muted-foreground hover:text-accent"
            >
              مجله و راهنما
            </Link>
          </div>
        </div>
      </div>
    </nav>
  );
}
