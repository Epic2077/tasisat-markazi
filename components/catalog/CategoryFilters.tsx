"use client";

import { useState } from "react";
import Link from "next/link";
import { Check, ChevronDown, RotateCcw, SlidersHorizontal } from "lucide-react";
import {
  buildCatalogHref,
  type FilterConfig,
  type SerializedFilters,
} from "@/src/lib/product-filters";
import { toPersianDigits } from "@/src/lib/persian";

function toggleValue(values: string[], value: string): string[] {
  return values.includes(value)
    ? values.filter((v) => v !== value)
    : [...values, value];
}

function FilterOption({
  href,
  label,
  isSelected,
}: {
  href: ReturnType<typeof buildCatalogHref>;
  label: string;
  isSelected: boolean;
}) {
  return (
    <Link
      href={href}
      aria-pressed={isSelected}
      className={`group flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-sm transition-all duration-200 ${
        isSelected
          ? "bg-gradient-to-l from-accent/25 via-accent/10 to-transparent font-semibold text-foreground ring-1 ring-accent/40"
          : "text-muted-foreground hover:bg-muted hover:text-foreground"
      }`}
    >
      <span
        className={`flex size-[18px] shrink-0 items-center justify-center rounded-md border transition-all duration-200 ${
          isSelected
            ? "border-accent bg-accent text-primary shadow-sm"
            : "border-border bg-card group-hover:border-accent/60 group-hover:shadow-sm"
        }`}
      >
        <Check
          className={`size-3 stroke-[3] transition-transform duration-200 ${
            isSelected ? "scale-100" : "scale-0"
          }`}
        />
      </span>
      <span className="leading-5">{label}</span>
    </Link>
  );
}

export default function CategoryFilters({
  basePath,
  state,
  config,
}: {
  basePath: string;
  state: SerializedFilters;
  config: FilterConfig;
}) {
  const [open, setOpen] = useState(false);

  const hasActive =
    state.brands.length > 0 || Object.keys(state.attributes).length > 0;
  const activeCount =
    state.brands.length +
    Object.values(state.attributes).reduce(
      (count, values) => count + values.length,
      0,
    );
  const clearHref = buildCatalogHref(basePath, {
    sort: state.sort,
    page: 1,
    brands: [],
    attributes: {},
  });

  return (
    <div className="lg:sticky lg:top-6 lg:self-start">
      <button
        type="button"
        onClick={() => setOpen((current) => !current)}
        aria-expanded={open}
        aria-controls="category-filters"
        className="flex h-12 w-full items-center justify-between rounded-2xl border border-accent/30 bg-card px-4 text-sm font-semibold shadow-sm transition-all hover:border-accent/60 hover:shadow-md lg:hidden"
      >
        <span className="flex items-center gap-2.5">
          <span className="flex size-8 items-center justify-center rounded-xl bg-accent/15 text-accent">
            <SlidersHorizontal className="size-4" />
          </span>
          فیلترها
          {activeCount > 0 && (
            <span className="flex size-5 items-center justify-center rounded-full bg-accent text-[11px] font-bold text-primary">
              {toPersianDigits(activeCount)}
            </span>
          )}
        </span>
        <ChevronDown
          className={`size-4 text-muted-foreground transition-transform duration-300 ${open ? "rotate-180" : ""}`}
        />
      </button>

      <aside
        id="category-filters"
        aria-label="فیلترها"
        className={`${open ? "block" : "hidden"} mt-3 overflow-hidden rounded-3xl border border-border/70 bg-card shadow-[0_8px_30px_-12px_rgba(26,30,45,0.18)] lg:mt-0 lg:block`}
      >
        <div className="flex items-center justify-between gap-2 border-b border-border/60 bg-gradient-to-l from-accent/15 via-accent/5 to-transparent px-4 py-4">
          <div className="flex items-center gap-2.5">
            <span className="flex size-9 items-center justify-center rounded-2xl bg-accent text-primary shadow-sm">
              <SlidersHorizontal className="size-4" />
            </span>
            <h2 className="text-sm font-extrabold tracking-tight">فیلترها</h2>
            {activeCount > 0 && (
              <span className="flex size-5 items-center justify-center rounded-full bg-primary text-[11px] font-bold text-primary-foreground">
                {toPersianDigits(activeCount)}
              </span>
            )}
          </div>
          {hasActive && (
            <Link
              href={clearHref}
              className="flex items-center gap-1 rounded-full border border-border/80 bg-card/70 px-2.5 py-1 text-[11px] font-medium text-muted-foreground transition-colors hover:border-accent/50 hover:text-accent"
            >
              <RotateCcw className="size-3" />
              حذف همه
            </Link>
          )}
        </div>

        <div className="space-y-5 p-4">
          {config.attributes.map((attribute) => {
          const selected = state.attributes[attribute.code] ?? [];
          return (
            <fieldset key={attribute.id}>
              <legend className="mb-2 flex w-full items-center gap-2 text-xs font-bold tracking-wide text-muted-foreground">
                <span className="h-3.5 w-1 rounded-full bg-accent" />
                {attribute.name}
              </legend>
              <ul className="space-y-1">
                {attribute.options.map((option) => {
                  const isSelected = selected.includes(option.value);
                  const nextValues = toggleValue(selected, option.value);
                  const nextAttributes = { ...state.attributes };
                  if (nextValues.length > 0)
                    nextAttributes[attribute.code] = nextValues;
                  else delete nextAttributes[attribute.code];
                  const href = buildCatalogHref(basePath, {
                    ...state,
                    page: 1,
                    attributes: nextAttributes,
                  });
                  return (
                    <li key={option.id}>
                      <FilterOption
                        href={href}
                        label={option.value}
                        isSelected={isSelected}
                      />
                    </li>
                  );
                })}
              </ul>
            </fieldset>
          );
        })}

        {config.brands.length > 0 && (
          <fieldset>
            <legend className="mb-2 flex w-full items-center gap-2 text-xs font-bold tracking-wide text-muted-foreground">
              <span className="h-3.5 w-1 rounded-full bg-accent" />
              برند
            </legend>
            <ul className="space-y-1">
              {config.brands.map((brand) => {
                const isSelected = state.brands.includes(brand.slug);
                const nextBrands = toggleValue(state.brands, brand.slug);
                const href = buildCatalogHref(basePath, {
                  ...state,
                  page: 1,
                  brands: nextBrands,
                });
                return (
                  <li key={brand.id}>
                    <FilterOption
                      href={href}
                      label={brand.name}
                      isSelected={isSelected}
                    />
                  </li>
                );
              })}
            </ul>
          </fieldset>
        )}
        </div>
      </aside>
    </div>
  );
}
