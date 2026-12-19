"use client";

import { useState } from "react";
import Link from "next/link";
import { ChevronDown, ChevronLeft } from "lucide-react";
import type { AppRoute } from "@/src/lib/routes";
import type { NavMenuCategory } from "@/src/services/catalog";

function brandHref(brandSlug: string): AppRoute {
  return `/brands/${brandSlug}`;
}

function BrandChip({
  brand,
}: {
  brand: { slug: string; name: string };
}) {
  return (
    <Link
      href={brandHref(brand.slug)}
      className="rounded-full border border-border px-2 py-0.5 text-[11px] text-muted-foreground transition-colors hover:border-accent hover:text-accent"
    >
      {brand.name}
    </Link>
  );
}

function DesktopNavList({
  nodes,
}: {
  nodes: NavMenuCategory["subcategories"];
}) {
  return (
    <ul className="space-y-1.5">
      {nodes.map((node) => (
        <li key={node.slug}>
          <Link
            href={`/categories/${node.slug}` as AppRoute}
            className="block text-sm leading-6 text-muted-foreground transition-colors hover:text-accent"
          >
            {node.name}
          </Link>
          {node.children.length > 0 && (
            <div className="mt-1.5 border-r border-border/60 pr-3">
              <DesktopNavList nodes={node.children} />
            </div>
          )}
        </li>
      ))}
    </ul>
  );
}

function MobileSubcategoryTree({
  node,
}: {
  node: NavMenuCategory["subcategories"][number];
}) {
  return (
    <div>
      <Link
        href={`/categories/${node.slug}` as AppRoute}
        className="text-sm font-semibold hover:text-accent"
      >
        {node.name}
      </Link>
      {node.description && (
        <p className="mt-0.5 text-xs leading-5 text-muted-foreground">
          {node.description}
        </p>
      )}
      {node.children.length > 0 && (
        <ul className="mt-1.5 space-y-1.5 border-r border-border/60 pr-3">
          {node.children.map((child) => (
            <li key={child.slug}>
              <MobileSubcategoryTree node={child} />
            </li>
          ))}
        </ul>
      )}
      {node.brands.length > 0 && (
        <div className="mt-1.5 flex flex-wrap gap-1.5">
          {node.brands.map((brand) => (
            <BrandChip key={brand.slug} brand={brand} />
          ))}
        </div>
      )}
    </div>
  );
}

/** Desktop mega menu: categories with children expand into columns; leaves link directly. */
export function DesktopCategoriesMenu({ menu }: { menu: NavMenuCategory[] }) {
  const expandable = menu.filter((category) => category.subcategories.length > 0);
  const [activeSlug, setActiveSlug] = useState(expandable[0]?.slug ?? "");
  const active =
    expandable.find((category) => category.slug === activeSlug) ??
    expandable[0] ??
    menu[0];
  if (!active) return null;

  return (
    <div className="flex h-[400px] w-[min(920px,92vw)] overflow-hidden rounded-xl bg-popover text-popover-foreground shadow-xl">
      <div className="flex w-56 shrink-0 flex-col border-l border-border/70 bg-muted/30">
        <ul className="flex-1 space-y-0.5 overflow-y-auto p-1.5">
          {menu.map((category) => {
            const isExpandable = category.subcategories.length > 0;
            const isActive = isExpandable && category.slug === active.slug;

            if (!isExpandable) {
              return (
                <li key={category.slug}>
                  <Link
                    href={`/categories/${category.slug}` as AppRoute}
                    className="flex w-full items-center rounded-lg px-3 py-2 text-right text-sm transition-colors hover:bg-background/70 hover:text-accent"
                  >
                    {category.name}
                  </Link>
                </li>
              );
            }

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
        {active.subcategories.length > 0 ? (
          <>
            <Link
              href={`/categories/${active.slug}` as AppRoute}
              className="mb-4 inline-flex items-center gap-1 text-sm font-bold text-accent hover:underline"
            >
              همه محصولات {active.name}
              <ChevronLeft className="size-4" />
            </Link>

            <div className="grid gap-x-6 gap-y-5 sm:grid-cols-2 lg:grid-cols-3">
              {active.subcategories.map((sub) => (
                <section key={sub.slug} className="min-w-0">
                  <Link
                    href={`/categories/${sub.slug}` as AppRoute}
                    className="mb-2 flex items-center gap-1.5 text-sm font-bold hover:text-accent"
                  >
                    <span className="h-4 w-0.5 shrink-0 rounded-full bg-accent" />
                    <span>{sub.name}</span>
                    <ChevronLeft className="size-3.5 shrink-0 text-muted-foreground" />
                  </Link>

                  {sub.children.length > 0 ? (
                    <DesktopNavList nodes={sub.children} />
                  ) : sub.brands.length > 0 ? (
                    <div className="flex flex-wrap gap-1.5">
                      {sub.brands.map((brand) => (
                        <BrandChip key={brand.slug} brand={brand} />
                      ))}
                    </div>
                  ) : null}
                </section>
              ))}
            </div>

            {active.brands.length > 0 && (
              <section className="mt-5 border-t border-border/60 pt-3">
                <p className="mb-2 flex items-center gap-1.5 text-sm font-bold">
                  <span className="h-4 w-0.5 shrink-0 rounded-full bg-accent" />
                  برندهای {active.name}
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {active.brands.map((brand) => (
                    <BrandChip key={brand.slug} brand={brand} />
                  ))}
                </div>
              </section>
            )}
          </>
        ) : (
          <div className="rounded-2xl border border-dashed border-border/70 bg-muted/20 p-5 text-center">
            <p className="text-sm font-bold">{active.name}</p>
            <p className="mt-1 text-xs text-muted-foreground">
              محصولات این دسته‌بندی را در فروشگاه ببینید.
            </p>
            <Link
              href={`/categories/${active.slug}` as AppRoute}
              className="mt-3 inline-flex h-9 items-center gap-1 rounded-lg bg-accent px-4 text-xs font-bold text-foreground transition-colors hover:bg-accent/80"
            >
              مشاهده محصولات {active.name}
              <ChevronLeft className="size-4" />
            </Link>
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
      {menu.map((category) =>
        category.subcategories.length === 0 ? (
          <Link
            key={category.slug}
            href={`/categories/${category.slug}` as AppRoute}
            className="flex items-center justify-between rounded-lg border border-border/60 px-3 py-2 text-sm font-semibold transition-colors hover:border-accent/60 hover:text-accent"
          >
            {category.name}
          </Link>
        ) : (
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
                <MobileSubcategoryTree key={sub.slug} node={sub} />
              ))}
            </div>
          </details>
        ),
      )}
    </div>
  );
}
