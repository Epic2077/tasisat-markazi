import { Suspense } from "react";
import type { Metadata } from "next";
import Image from "next/image";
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
  getBrandPage,
  listBrandProducts,
  type BrandPageData,
} from "@/src/services/catalog";
import { getSitemapData } from "@/src/services/seo";
import {
  buildCatalogHref,
  hasActiveFilters,
  parseProductFilters,
  toSerializedFilters,
} from "@/src/lib/product-filters";
import { buildMetadata } from "@/src/lib/seo";
import { decodeRouteParam } from "@/src/lib/routes";
import { breadcrumbJsonLd, itemListJsonLd } from "@/src/lib/json-ld";
import { siteConfig } from "@/src/lib/site";

export async function generateStaticParams() {
  const { brands } = await getSitemapData();
  return brands.map((brand) => ({ slug: brand.slug }));
}

export async function generateMetadata({
  params,
}: PageProps<"/brands/[slug]">): Promise<Metadata> {
  const slug = decodeRouteParam((await params).slug);
  const brand = await getBrandPage(slug);
  if (!brand) {
    return { title: { absolute: `برند یافت نشد | ${siteConfig.name}` } };
  }

  return buildMetadata({
    title: `محصولات ${brand.name} | خرید و قیمت | ${siteConfig.name}`,
    description: `خرید محصولات ${brand.name} با قیمت مناسب و ارسال سریع از ${siteConfig.name}.`,
    path: `/brands/${brand.slug}`,
    seo: brand.seo,
    image: brand.logo ? { url: brand.logo.key, alt: brand.name } : undefined,
  });
}

// Await params at the page level so unknown brand slugs return a real HTTP 404
// instead of a 200 App Shell (which would be a soft 404 for crawlers).
export default async function BrandPage(props: PageProps<"/brands/[slug]">) {
  const slug = decodeRouteParam((await props.params).slug);
  const brand = await getBrandPage(slug);
  if (!brand) notFound();

  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-6 md:px-8">
      <BrandHeader brand={brand} />
      <Suspense fallback={<ProductGridSkeleton />}>
        <BrandProducts brand={brand} searchParams={props.searchParams} />
      </Suspense>
    </main>
  );
}

function BrandHeader({ brand }: { brand: BrandPageData }) {
  return (
    <div className="mb-6 space-y-4">
      <JsonLd data={breadcrumbJsonLd(brand.breadcrumbs)} />
      <Breadcrumbs items={brand.breadcrumbs} />
      <div className="flex items-center gap-4">
        {brand.logo && (
          <div className="relative size-16 shrink-0 overflow-hidden rounded-2xl border border-border/70 bg-card shadow-sm sm:size-20">
            <Image
              src={brand.logo.key}
              alt={brand.logo.alt}
              fill
              sizes="80px"
              className="object-contain p-2"
            />
          </div>
        )}
        <div>
          <h1 className="text-xl font-black sm:text-2xl md:text-3xl">
            محصولات {brand.name}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            همه محصولات برند {brand.name} با قیمت و مشخصات کامل
          </p>
        </div>
      </div>
    </div>
  );
}

async function BrandProducts({
  brand,
  searchParams,
}: {
  brand: BrandPageData;
  searchParams: PageProps<"/brands/[slug]">["searchParams"];
}) {
  const rawParams = await searchParams;

  const parsed = parseProductFilters(rawParams, brand.filterConfig);
  const state = toSerializedFilters(parsed, brand.filterConfig);
  const result = await listBrandProducts({
    brandSlug: brand.slug,
    filters: parsed,
  });
  const basePath = `/brands/${brand.slug}`;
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
        config={brand.filterConfig}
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
