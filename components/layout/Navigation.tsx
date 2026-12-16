import Link from "next/link";
import type { Route } from "next";
import {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuTrigger,
  navigationMenuTriggerStyle,
} from "../ui/navigation-menu";
import { components } from "@/lib/context/Home";

export default function Navigation() {
  return (
    <NavigationMenu className="mx-auto z-10  min-w-full h-16 bg-[#FBF9F8]">
      <NavigationMenuList className="gap-8">
        <NavigationMenuItem>
          <NavigationMenuLink
            className={
              navigationMenuTriggerStyle() +
              "text-accent border-b-2 border-accent"
            }
            render={
              <Link className="text-accent" href="/">
                ØµÙØ­Ù‡ Ø§ØµÙ„ÛŒ
              </Link>
            }
          />
        </NavigationMenuItem>
        <NavigationMenuItem className="hidden md:flex">
          <NavigationMenuTrigger className="gap-2">
            Ù…Ø­ØµÙˆÙ„Ø§Øª
          </NavigationMenuTrigger>
          <NavigationMenuContent>
            <ul className="grid w-[400px] gap-2 md:w-[500px] md:grid-cols-2 lg:w-[600px]">
              {components.map((component) => (
                <ListItem
                  key={component.title}
                  title={component.title}
                  href={component.href}
                >
                  {component.description}
                </ListItem>
              ))}
            </ul>
          </NavigationMenuContent>
        </NavigationMenuItem>
        <NavigationMenuItem>
          <NavigationMenuLink
            className={navigationMenuTriggerStyle()}
            render={<Link href="/offers">Ù¾ÛŒØ´Ù†Ù‡Ø§Ø¯ ÙˆÛŒÚ˜Ù‡</Link>}
          />
        </NavigationMenuItem>
        <NavigationMenuItem>
          <NavigationMenuLink
            className={navigationMenuTriggerStyle()}
            render={<Link href="/blog">Ù…Ø¬Ù„Ù‡ Ùˆ Ø±Ø§Ù‡Ù†Ù…Ø§</Link>}
          />
        </NavigationMenuItem>
        <NavigationMenuItem>
          <NavigationMenuLink
            className={navigationMenuTriggerStyle()}
            render={<Link href="/about">Ø¯Ø±Ø¨Ø§Ø±Ù‡ Ù…Ø§</Link>}
          />
        </NavigationMenuItem>
        <NavigationMenuItem>
          <NavigationMenuLink
            className={navigationMenuTriggerStyle()}
            render={<Link href="/contact">ØªÙ…Ø§Ø³ Ø¨Ø§ Ù…Ø§</Link>}
          />
        </NavigationMenuItem>
      </NavigationMenuList>
    </NavigationMenu>
  );
}

function ListItem({
  title,
  children,
  href,
  ...props
}: React.ComponentPropsWithoutRef<"li"> & { href: Route<string> }) {
  return (
    <li {...props}>
      <NavigationMenuLink
        render={
          <Link href={href}>
            <div className="flex flex-col gap-1 text-sm">
              <div className="leading-none font-medium">{title}</div>
              <div className="line-clamp-2 text-muted-foreground">
                {children}
              </div>
            </div>
          </Link>
        }
      />
    </li>
  );
}
