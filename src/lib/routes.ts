import type { Route } from "next";

/**
 * Internal app hrefs: every static route plus the dynamic catalog routes.
 * (Next's bare `Route` type only covers static routes.)
 */
export type AppRoute =
  | Route<`/brands/${string}`>
  | Route<`/categories/${string}`>
  | Route<`/products/${string}`>;

/** Route params for non-ASCII slugs may arrive percent-encoded. */
export function decodeRouteParam(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}
