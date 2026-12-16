"use client";

import { useState } from "react";
import Link from "next/link";
import { ChevronDown, ChevronLeft } from "lucide-react";
import type { AppRoute } from "@/src/lib/routes";
import type { NavMenuCategory } from "@/src/services/catalog";

function brandHref(categorySlug: string, brandSlug: string): AppRoute {
  return `/categories/${categorySlug}?brand=${brandSlug}` as AppRoute;
}

function BrandChip({
  categorySlug,
  brand,
}: {
  categorySlug: string;
  brand: { slug: string; name: string };
}) {
  return (
    <Link
      href={brandHref(categorySlug, brand.slug)}
      className="rounded-full border border-border px-2 py-0.5 text-[11px] text-muted-foreground transition-colors hover:border-accent hover:text-accent"
    >
      {brand.name}
    </Link>
  );
}

/** Desktop mega menu: root categories on the right, subcategories + brands on the left. */
export function DesktopCategoriesMenu({ menu }: { menu: NavMenuCategory[] }) {
  const [activeSlug, setActiveSlug] = useState(menu[0]?.slug ?? "");
  const active = menu.find((category) => category.slug === activeSlug) ?? menu[0];
  if (!active) return null;

  return (
    <div className="flex h-[380px] w-[min(920px,92vw)] overflow-hidden rounded-xl bg-popover text-popover-foreground">
      <div className="flex w-56 shrink-0 flex-col border-l border-border/70 bg-muted/30">
        <ul className="flex-1 overflow-y-auto p-1.5">
          {menu.map((category) => {
            const isActive = category.slug === active.slug;
            return (
              <li key={category.slug}>
                <button
                  type="button"
                  onMouseEnter={() => setActiveSlug(category.slug)}
                  onFocus={() => setActiveSlug(category.slug)}
                  onClick={() => setActiveSlug(category.slug)}
                  aria-expanded={isActive}
                  className={`flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg px-3 py-2 text-right text-sm transition-colors ${
                    isActive
                      ? "bg-background font-bold text-accent shadow-sm"
                      : "hover:bg-background/70"
                  }`}
                >
                  <span>{category.name}</span>
                  <ChevronLeft
                    className={`size-4 shrink-0 transition-transform ${isActive ? "text-accent" : "text-muted-foreground"}`}
                  />
                </button>
              </li>
            );
          })}
        </ul>

        <div className="border-t border-border/70 p-2">
          <Link
            href="/products"
            className="flex h-9 w-full items-center justify-center gap-1 rounded-lg bg-accent text-sm font-bold text-foreground transition-colors hover:bg-accent/80"
          >
            همه محصولات
            <ChevronLeft className="size-4" />
          </Link>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4">
        <div className="mb-3">
          <Link
            href={`/categories/${active.slug}` as AppRoute}
            className="text-base font-bold hover:text-accent"
          >
            {active.name}
          </Link>
          {active.description && (
            <p className="mt-1 line-clamp-2 text-xs leading-6 text-muted-foreground">
              {active.description}
            </p>
          )}
        </div>

        {active.subcategories.length > 0 && (
          <div className="grid gap-3 sm:grid-cols-2">
            {active.subcategories.map((sub) => (
              <div
                key={sub.slug}
                className="rounded-xl border border-border/60 p-3"
              >
                <Link
                  href={`/categories/${sub.slug}` as AppRoute}
                  className="text-sm font-semibold hover:text-accent"
                >
                  {sub.name}
                </Link>
                {sub.description && (
                  <p className="mt-1 text-xs leading-5 text-muted-foreground">
                    {sub.description}
                  </p>
                )}
                {sub.brands.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {sub.brands.map((brand) => (
                      <BrandChip key={brand.slug} categorySlug={sub.slug} brand={brand} />
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {active.brands.length > 0 && (
          <div className="mt-4 border-t border-border/60 pt-3">
            <p className="mb-2 text-xs font-semibold text-muted-foreground">
              {active.subcategories.length > 0
                ? `همه برندهای ${active.name}`
                : `برندهای این دسته‌بندی`}
            </p>
            <div className="flex flex-wrap gap-1.5">
              {active.brands.map((brand) => (
                <BrandChip key={brand.slug} categorySlug={active.slug} brand={brand} />
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

/** Mobile accordion menu: expandable categories with subcategories and brands. */
export function MobileCategoriesMenu({ menu }: { menu: NavMenuCategory[] }) {
  return (
    <div className="space-y-1.5">
      <Link
        href="/products"
        className="flex h-10 w-full items-center justify-center gap-1 rounded-lg bg-accent text-sm font-bold text-foreground transition-colors hover:bg-accent/80"
      >
        همه محصولات
        <ChevronLeft className="size-4" />
      </Link>
      {menu.map((category) => (
        <details key={category.slug} className="group rounded-lg border border-border/60">
          <summary className="flex cursor-pointer list-none items-center justify-between px-3 py-2 text-sm font-semibold">
            <span>{category.name}</span>
            <ChevronDown className="size-4 transition group-open:rotate-180" />
          </summary>
          <div className="space-y-3 border-t border-border/60 p-3">
            <Link
              href={`/categories/${category.slug}` as AppRoute}
              className="block text-sm font-bold text-accent"
            >
              مشاهده همه {category.name}
            </Link>
            {category.description && (
              <p className="text-xs leading-5 text-muted-foreground">
                {category.description}
              </p>
            )}
            {category.subcategories.map((sub) => (
              <div key={sub.slug}>
                <Link
                  href={`/categories/${sub.slug}` as AppRoute}
                  className="text-sm font-semibold hover:text-accent"
                >
                  {sub.name}
                </Link>
                {sub.description && (
                  <p className="mt-0.5 text-xs leading-5 text-muted-foreground">
                    {sub.description}
                  </p>
                )}
                {sub.brands.length > 0 && (
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {sub.brands.map((brand) => (
                      <BrandChip key={brand.slug} categorySlug={sub.slug} brand={brand} />
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </details>
      ))}
    </div>
  );
}
