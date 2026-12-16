import { normalizePersian } from "./persian";
import type { AppRoute } from "./routes";

export const PAGE_SIZE = 12;

export const SORT_KEYS = ["newest", "price_asc", "price_desc"] as const;
export type SortKey = (typeof SORT_KEYS)[number];

export const SORT_LABELS: Record<SortKey, string> = {
  newest: "جدیدترین",
  price_asc: "ارزان‌ترین",
  price_desc: "گران‌ترین",
};

export type RawSearchParams = Record<string, string | string[] | undefined>;

export type FilterOption = { id: string; value: string };

export type FilterAttributeConfig = {
  id: string;
  code: string;
  name: string;
  options: FilterOption[];
};

export type FilterBrandConfig = { id: string; slug: string; name: string };

export type FilterConfig = {
  attributes: FilterAttributeConfig[];
  brands: FilterBrandConfig[];
};

export type AttributeSelection = { attributeId: string; optionIds: string[] };

export type ParsedFilters = {
  page: number;
  sort: SortKey;
  brandIds: string[];
  attributeSelections: AttributeSelection[];
};

const MAX_PAGE = 10_000;

function firstValue(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

function allValues(value: string | string[] | undefined): string[] {
  if (value === undefined) return [];
  const list = Array.isArray(value) ? value : [value];
  return list.flatMap((v) => v.split(",")).map((v) => v.trim()).filter(Boolean);
}

export function parseSort(raw: string | string[] | undefined): SortKey {
  const value = firstValue(raw);
  return (SORT_KEYS as readonly string[]).includes(value ?? "")
    ? (value as SortKey)
    : "newest";
}

export function parsePage(raw: string | string[] | undefined): number {
  const parsed = Number.parseInt(firstValue(raw) ?? "", 10);
  if (!Number.isFinite(parsed) || parsed < 1) return 1;
  return Math.min(parsed, MAX_PAGE);
}

/**
 * Parses raw URL search params into a whitelisted filter object. Unknown
 * attributes, unknown option values and unknown brands are silently ignored so
 * the result is safe to use as a cache key and as a SQL filter input.
 */
export function parseProductFilters(
  params: RawSearchParams,
  config: FilterConfig,
): ParsedFilters {
  const brandBySlug = new Map(config.brands.map((b) => [b.slug, b.id]));
  const brandIds = Array.from(
    new Set(allValues(params["brand"]).map((slug) => brandBySlug.get(slug)).filter((id): id is string => Boolean(id))),
  );

  const attributeSelections: AttributeSelection[] = [];
  for (const attribute of config.attributes) {
    const rawValues = allValues(params[`attr.${attribute.code}`]);
    if (rawValues.length === 0) continue;

    const optionByNormalizedValue = new Map(
      attribute.options.map((option) => [normalizePersian(option.value), option.id]),
    );
    const optionIds = Array.from(
      new Set(
        rawValues
          .map((value) => optionByNormalizedValue.get(normalizePersian(value)))
          .filter((id): id is string => Boolean(id)),
      ),
    );
    if (optionIds.length > 0) {
      attributeSelections.push({ attributeId: attribute.id, optionIds });
    }
  }

  return {
    page: parsePage(params["page"]),
    sort: parseSort(params["sort"]),
    brandIds,
    attributeSelections,
  };
}

export function hasActiveFilters(filters: ParsedFilters): boolean {
  return (
    filters.brandIds.length > 0 ||
    filters.attributeSelections.length > 0 ||
    filters.sort !== "newest" ||
    filters.page > 1
  );
}

export type SerializedFilters = {
  sort: SortKey;
  page: number;
  brands: string[];
  attributes: Record<string, string[]>;
};

/**
 * Builds a query string for catalog links from the UI-facing filter state.
 * Empty/default values are omitted to keep canonical URLs clean.
 */
export function buildCatalogQueryString(state: SerializedFilters): string {
  const params = new URLSearchParams();
  if (state.sort !== "newest") params.set("sort", state.sort);
  if (state.page > 1) params.set("page", String(state.page));
  for (const brand of state.brands) params.append("brand", brand);
  for (const [code, values] of Object.entries(state.attributes)) {
    for (const value of values) params.append(`attr.${code}`, value);
  }
  const qs = params.toString();
  return qs ? `?${qs}` : "";
}

export function buildCatalogHref(
  basePath: string,
  state: SerializedFilters,
): AppRoute {
  return `${basePath}${buildCatalogQueryString(state)}` as AppRoute;
}

/** Converts parsed filters (id-based) back to UI state (slug/value-based). */
export function toSerializedFilters(
  filters: ParsedFilters,
  config: FilterConfig,
): SerializedFilters {
  const slugById = new Map(config.brands.map((b) => [b.id, b.slug]));
  const attributes: Record<string, string[]> = {};
  for (const selection of filters.attributeSelections) {
    const attribute = config.attributes.find((a) => a.id === selection.attributeId);
    if (!attribute) continue;
    const valueById = new Map(attribute.options.map((o) => [o.id, o.value]));
    const values = selection.optionIds
      .map((id) => valueById.get(id))
      .filter((v): v is string => Boolean(v));
    if (values.length > 0) attributes[attribute.code] = values;
  }
  return {
    sort: filters.sort,
    page: filters.page,
    brands: filters.brandIds.map((id) => slugById.get(id)).filter((s): s is string => Boolean(s)),
    attributes,
  };
}
