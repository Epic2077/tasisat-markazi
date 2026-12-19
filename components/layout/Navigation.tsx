import Link from "next/link";
import { ChevronDown } from "lucide-react";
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
import type { MenuLink } from "@/src/services/content";

const DEFAULT_LINKS: MenuLink[] = [
  { id: "home", label: "صفحه اصلی", href: "/" },
  { id: "products", label: "محصولات", href: "#categories" },
  { id: "offers", label: "پیشنهاد ویژه", href: "/offers" },
  { id: "blog", label: "مجله و راهنما", href: "/blog" },
  { id: "about", label: "درباره ما", href: "/about" },
  { id: "contact", label: "تماس با ما", href: "/contact" },
];

export default function Navigation({
  menu,
  links = DEFAULT_LINKS,
}: {
  menu: NavMenuCategory[];
  links?: MenuLink[];
}) {
  const resolvedLinks = links.length > 0 ? links : DEFAULT_LINKS;
  const categoriesLink = resolvedLinks.find((link) => link.href === "#categories");
  const plainLinks = resolvedLinks.filter((link) => link.href !== "#categories");

  return (
    <nav aria-label="منوی اصلی" className="border-b border-border/60 bg-[#FBF9F8]">
      <div className="mx-auto max-w-7xl px-4">
        <NavigationMenu className="hidden h-16 min-w-full md:flex">
          <NavigationMenuList className="gap-6">
            {plainLinks.slice(0, 1).map((link) => (
              <NavigationMenuItem key={link.id}>
                <NavigationMenuLink
                  className={
                    navigationMenuTriggerStyle() +
                    (link.href === "/" ? " border-b-2 border-accent text-accent" : "")
                  }
                  render={
                    <Link
                      className={link.href === "/" ? "text-accent" : undefined}
                      href={link.href as "/"}
                    >
                      {link.label}
                    </Link>
                  }
                />
              </NavigationMenuItem>
            ))}
            {categoriesLink && (
              <NavigationMenuItem>
                <NavigationMenuTrigger className="gap-2">
                  {categoriesLink.label}
                </NavigationMenuTrigger>
                <NavigationMenuContent>
                  <DesktopCategoriesMenu menu={menu} />
                </NavigationMenuContent>
              </NavigationMenuItem>
            )}
            {plainLinks.slice(1).map((link) => (
              <NavigationMenuItem key={link.id}>
                <NavigationMenuLink
                  className={navigationMenuTriggerStyle()}
                  render={<Link href={link.href as "/"}>{link.label}</Link>}
                />
              </NavigationMenuItem>
            ))}
          </NavigationMenuList>
        </NavigationMenu>

        <div className="space-y-2 py-2 md:hidden">
          <details className="group rounded-lg border border-border/70 bg-card">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-2 px-3 py-2 text-sm font-semibold">
              <span>دسته‌بندی محصولات</span>
              <ChevronDown className="size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180" />
            </summary>
            <div className="border-t border-border/60 p-2">
              <MobileCategoriesMenu menu={menu} />
            </div>
          </details>

          <div className="flex items-center gap-4 overflow-x-auto pb-1 text-sm">
            {plainLinks.map((link) => (
              <Link
                key={link.id}
                href={link.href as "/"}
                className={
                  link.href === "/"
                    ? "whitespace-nowrap font-semibold text-accent"
                    : "whitespace-nowrap text-muted-foreground hover:text-accent"
                }
              >
                {link.label}
              </Link>
            ))}
          </div>
        </div>
      </div>
    </nav>
  );
}
