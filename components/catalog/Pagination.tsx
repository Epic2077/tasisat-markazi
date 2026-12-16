import Link from "next/link";
import type { AppRoute } from "@/src/lib/routes";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { toPersianDigits } from "@/src/lib/persian";

function getPageWindow(page: number, totalPages: number): (number | "ellipsis")[] {
  const pages = new Set<number>([1, totalPages, page - 1, page, page + 1]);
  const valid = [...pages].filter((p) => p >= 1 && p <= totalPages).sort((a, b) => a - b);

  const result: (number | "ellipsis")[] = [];
  let previous = 0;
  for (const current of valid) {
    if (current - previous > 1) result.push("ellipsis");
    result.push(current);
    previous = current;
  }
  return result;
}

export default function Pagination({
  page,
  totalPages,
  buildHref,
}: {
  page: number;
  totalPages: number;
  buildHref: (page: number) => AppRoute;
}) {
  if (totalPages <= 1) return null;

  const itemClass =
    "flex size-9 items-center justify-center rounded-lg border border-border text-sm transition-colors";

  return (
    <nav aria-label="صفحه‌بندی" className="mt-8 flex items-center justify-center gap-2">
      {page > 1 && (
        <Link
          href={buildHref(page - 1)}
          aria-label="صفحه قبلی"
          className={`${itemClass} hover:bg-muted`}
        >
          <ChevronRight className="size-4" />
        </Link>
      )}

      {getPageWindow(page, totalPages).map((item, index) =>
        item === "ellipsis" ? (
          <span key={`ellipsis-${index}`} className="px-1 text-muted-foreground">
            …
          </span>
        ) : (
          <Link
            key={item}
            href={buildHref(item)}
            aria-current={item === page ? "page" : undefined}
            className={`${itemClass} ${
              item === page
                ? "border-primary bg-primary text-primary-foreground"
                : "hover:bg-muted"
            }`}
          >
            {toPersianDigits(item)}
          </Link>
        ),
      )}

      {page < totalPages && (
        <Link
          href={buildHref(page + 1)}
          aria-label="صفحه بعدی"
          className={`${itemClass} hover:bg-muted`}
        >
          <ChevronLeft className="size-4" />
        </Link>
      )}
    </nav>
  );
}
