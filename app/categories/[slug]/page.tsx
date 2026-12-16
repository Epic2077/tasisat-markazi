import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import Breadcrumbs from "@/components/shared/Breadcrumbs";
import JsonLd from "@/components/shared/JsonLd";
import ProductGrid from "@/components/Products/ProductGrid";
import Pagination from "@/components/catalog/Pagination";
import CatalogToolbar from "@/components/catalog/CatalogToolbar";
import CategoryFilters from "@/components/catalog/CategoryFilters";
import { ProductGridSkeleton } from "@/components/catalog/CatalogSkeleton";
import {
  getCategoryPage,
  listCategoryProducts,
  type CategoryPageData,
} from "@/src/services/catalog";
import { getSitemapData } from "@/src/services/seo";
import {
  buildCatalogHref,
  hasActiveFilters,
  parseProductFilters,
  toSerializedFilters,
} from "@/src/lib/product-filters";
import { buildMetadata } from "@/src/lib/seo";
import { breadcrumbJsonLd, itemListJsonLd } from "@/src/lib/json-ld";
import { siteConfig } from "@/src/lib/site";

export async function generateStaticParams() {
  const { categories } = await getSitemapData();
  return categories.map((category) => ({ slug: category.slug }));
}

export async function generateMetadata({
  params,
  searchParams,
}: PageProps<"/categories/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const category = await getCategoryPage(slug);
  if (!category) {
    return { title: { absolute: `دسته‌بندی یافت نشد | ${siteConfig.name}` } };
  }

  const rawParams = await searchParams;
  const parsed = parseProductFilters(rawParams, category.filterConfig);
  const filtered = hasActiveFilters(parsed);

  return buildMetadata({
    title: `${category.name} | خرید و قیمت | ${siteConfig.name}`,
    description:
      category.description ??
      `خرید ${category.name} با قیمت مناسب و ارسال سریع از ${siteConfig.name}.`,
    path: `/categories/${category.slug}`,
    seo: category.seo,
    image: category.imageKey
      ? { url: category.imageKey, alt: category.name }
      : undefined,
    // Indexation policy: only the clean category URL is indexable; filtered,
    // sorted or paginated URLs are noindex + canonical to the clean URL.
    robots: filtered ? "noindex, follow" : undefined,
  });
}

// Await params at the page level so unknown category slugs return a real HTTP
// 404 instead of a 200 App Shell (which would be a soft 404 for crawlers).
export default async function CategoryPage(props: PageProps<"/categories/[slug]">) {
  const { slug } = await props.params;
  const category = await getCategoryPage(slug);
  if (!category) notFound();

  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-6 md:px-8">
      <CategoryHeader category={category} />
      <Suspense fallback={<ProductGridSkeleton />}>
        <CategoryProducts
          category={category}
          searchParams={props.searchParams}
        />
      </Suspense>
    </main>
  );
}

function CategoryHeader({ category }: { category: CategoryPageData }) {
  return (
    <div className="mb-6 space-y-4">
      <JsonLd data={breadcrumbJsonLd(category.breadcrumbs)} />
      <Breadcrumbs items={category.breadcrumbs} />
      <div>
        <h1 className="text-2xl font-black md:text-3xl">{category.name}</h1>
        {category.description && (
          <p className="mt-2 max-w-4xl leading-8 text-muted-foreground">
            {category.description}
          </p>
        )}
      </div>
      {category.children.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {category.children.map((child) => (
            <Link
              key={child.slug}
              href={`/categories/${child.slug}`}
              className="rounded-full border border-border px-3 py-1 text-sm text-muted-foreground hover:border-accent hover:text-accent"
            >
              {child.name}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

async function CategoryProducts({
  category,
  searchParams,
}: {
  category: CategoryPageData;
  searchParams: PageProps<"/categories/[slug]">["searchParams"];
}) {
  const rawParams = await searchParams;

  const parsed = parseProductFilters(rawParams, category.filterConfig);
  const state = toSerializedFilters(parsed, category.filterConfig);
  const result = await listCategoryProducts({
    categorySlug: category.slug,
    filters: parsed,
  });
  const basePath = `/categories/${category.slug}`;
  const clearHref = buildCatalogHref(basePath, {
    sort: state.sort,
    page: 1,
    brands: [],
    attributes: {},
  });

  return (
    <div className="grid gap-6 lg:grid-cols-[240px_1fr]">
      <CategoryFilters
        basePath={basePath}
        state={state}
        config={category.filterConfig}
      />

      <div>
        <CatalogToolbar basePath={basePath} state={state} total={result.total} />

        {result.products.length > 0 ? (
          <>
            <JsonLd
              data={itemListJsonLd(
                result.products.map((product) => ({
                  name: product.name,
                  href: `/products/${product.slug}`,
                })),
              )}
            />
            <ProductGrid products={result.products} />
            <Pagination
              page={result.page}
              totalPages={result.totalPages}
              buildHref={(targetPage) =>
                buildCatalogHref(basePath, { ...state, page: targetPage })
              }
            />
          </>
        ) : (
          <div className="rounded-2xl border border-dashed border-border p-10 text-center">
            <p className="mb-3 text-muted-foreground">
              محصولی با این فیلترها یافت نشد.
            </p>
            {hasActiveFilters(parsed) && (
              <Link
                href={clearHref}
                className="text-sm font-semibold text-accent hover:underline"
              >
                حذف فیلترها
              </Link>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
