import Link from "next/link";
import {
  SORT_KEYS,
  SORT_LABELS,
  buildCatalogHref,
  type SerializedFilters,
} from "@/src/lib/product-filters";
import { toPersianDigits } from "@/src/lib/persian";

export default function CatalogToolbar({
  basePath,
  state,
  total,
}: {
  basePath: string;
  state: SerializedFilters;
  total: number;
}) {
  return (
    <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border/70 bg-card px-4 py-3">
      <p className="text-sm text-muted-foreground">
        {toPersianDigits(total)} محصول
      </p>
      <div className="flex flex-wrap items-center gap-1 text-sm">
        <span className="ml-2 text-muted-foreground">مرتب‌سازی:</span>
        {SORT_KEYS.map((key) => {
          const active = state.sort === key;
          const href = buildCatalogHref(basePath, { ...state, sort: key, page: 1 });
          return (
            <Link
              key={key}
              href={href}
              aria-current={active ? "true" : undefined}
              className={`rounded-lg px-3 py-1.5 transition-colors ${
                active
                  ? "bg-primary text-primary-foreground"
                  : "hover:bg-muted"
              }`}
            >
              {SORT_LABELS[key]}
            </Link>
          );
        })}
      </div>
    </div>
  );
}
