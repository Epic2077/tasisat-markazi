import Link from "next/link";
import type { AppRoute } from "@/src/lib/routes";
import { ChevronLeft } from "lucide-react";

export default function Breadcrumbs({
  items,
}: {
  items: { name: string; href: string }[];
}) {
  return (
    <nav aria-label="مسیر صفحه" className="text-xs text-muted-foreground sm:text-sm">
      <ol className="flex flex-wrap items-center gap-1">
        {items.map((item, index) => {
          const isLast = index === items.length - 1;
          return (
            <li key={item.href} className="flex items-center gap-1">
              {isLast ? (
                <span aria-current="page" className="font-medium text-foreground">
                  {item.name}
                </span>
              ) : (
                <Link
                  href={item.href as AppRoute}
                  className="hover:text-accent"
                >
                  {item.name}
                </Link>
              )}
              {!isLast && <ChevronLeft className="size-3.5" aria-hidden />}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
