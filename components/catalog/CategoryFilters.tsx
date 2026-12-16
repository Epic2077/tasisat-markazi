import Link from "next/link";
import { Check } from "lucide-react";
import {
  buildCatalogHref,
  type FilterConfig,
  type SerializedFilters,
} from "@/src/lib/product-filters";

function toggleValue(values: string[], value: string): string[] {
  return values.includes(value)
    ? values.filter((v) => v !== value)
    : [...values, value];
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
  const hasActive =
    state.brands.length > 0 || Object.keys(state.attributes).length > 0;
  const clearHref = buildCatalogHref(basePath, {
    sort: state.sort,
    page: 1,
    brands: [],
    attributes: {},
  });

  return (
    <aside aria-label="فیلترها" className="space-y-5">
      <div className="flex items-center justify-between">
        <h2 className="font-bold">فیلترها</h2>
        {hasActive && (
          <Link href={clearHref} className="text-xs text-accent hover:underline">
            حذف همه
          </Link>
        )}
      </div>

      {config.attributes.map((attribute) => {
        const selected = state.attributes[attribute.code] ?? [];
        return (
          <fieldset key={attribute.id} className="space-y-2">
            <legend className="mb-1 text-sm font-semibold">{attribute.name}</legend>
            <ul className="space-y-1.5">
              {attribute.options.map((option) => {
                const isSelected = selected.includes(option.value);
                const nextValues = toggleValue(selected, option.value);
                const nextAttributes = { ...state.attributes };
                if (nextValues.length > 0) nextAttributes[attribute.code] = nextValues;
                else delete nextAttributes[attribute.code];
                const href = buildCatalogHref(basePath, {
                  ...state,
                  page: 1,
                  attributes: nextAttributes,
                });
                return (
                  <li key={option.id}>
                    <Link
                      href={href}
                      aria-pressed={isSelected}
                      className={`flex items-center gap-2 rounded-md px-2 py-1 text-sm transition-colors ${
                        isSelected
                          ? "bg-accent/15 font-semibold text-foreground"
                          : "text-muted-foreground hover:bg-muted"
                      }`}
                    >
                      <span
                        className={`flex size-4 items-center justify-center rounded border ${
                          isSelected
                            ? "border-accent bg-accent text-foreground"
                            : "border-border"
                        }`}
                      >
                        {isSelected && <Check className="size-3" />}
                      </span>
                      {option.value}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </fieldset>
        );
      })}

      {config.brands.length > 0 && (
        <fieldset className="space-y-2">
          <legend className="mb-1 text-sm font-semibold">برند</legend>
          <ul className="space-y-1.5">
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
                  <Link
                    href={href}
                    aria-pressed={isSelected}
                    className={`flex items-center gap-2 rounded-md px-2 py-1 text-sm transition-colors ${
                      isSelected
                        ? "bg-accent/15 font-semibold text-foreground"
                        : "text-muted-foreground hover:bg-muted"
                    }`}
                  >
                    <span
                      className={`flex size-4 items-center justify-center rounded border ${
                        isSelected
                          ? "border-accent bg-accent text-foreground"
                          : "border-border"
                      }`}
                    >
                      {isSelected && <Check className="size-3" />}
                    </span>
                    {brand.name}
                  </Link>
                </li>
              );
            })}
          </ul>
        </fieldset>
      )}
    </aside>
  );
}
