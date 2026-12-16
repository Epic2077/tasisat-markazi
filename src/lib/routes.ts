import type { Route } from "next";

/**
 * Internal app hrefs: every static route plus the dynamic catalog routes.
 * (Next's bare `Route` type only covers static routes.)
 */
export type AppRoute =
  | Route<`/categories/${string}`>
  | Route<`/products/${string}`>;
