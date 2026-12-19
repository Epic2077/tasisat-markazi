import { Suspense } from "react";
import type { Metadata } from "next";
import Breadcrumbs from "@/components/shared/Breadcrumbs";
import ProductGrid from "@/components/Products/ProductGrid";
import Pagination from "@/components/catalog/Pagination";
import CatalogToolbar from "@/components/catalog/CatalogToolbar";
import { ProductGridSkeleton } from "@/components/catalog/CatalogSkeleton";
import { getProductsPage } from "@/src/services/catalog";
import {
  buildCatalogHref,
  parsePage,
  parseSort,
  type SerializedFilters,
} from "@/src/lib/product-filters";
import { buildMetadata } from "@/src/lib/seo";
import { siteConfig } from "@/src/lib/site";

export const metadata: Metadata = buildMetadata({
  title: `همه محصولات | ${siteConfig.name}`,
  description:
    "مشاهده و خرید انواع بخاری، کولر آبی، اسپیلت، پکیج، رادیاتور و حوله خشک‌کن با قیمت روز و ارسال سریع.",
  path: "/products",
});

export default function ProductsPage(props: PageProps<"/products">) {
  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-6 md:px-8">
      <div className="mb-4 space-y-3">
        <Breadcrumbs
          items={[
            { name: "خانه", href: "/" },
            { name: "همه محصولات", href: "/products" },
          ]}
        />
        <h1 className="text-xl font-black sm:text-2xl md:text-3xl">همه محصولات</h1>
      </div>

      <Suspense fallback={<ProductGridSkeleton />}>
        <ProductsList searchParams={props.searchParams} />
      </Suspense>
    </main>
  );
}

async function ProductsList({
  searchParams,
}: Pick<PageProps<"/products">, "searchParams">) {
  const params = await searchParams;
  const sort = parseSort(params.sort);
  const page = parsePage(params.page);
  const state: SerializedFilters = { sort, page, brands: [], attributes: {} };

  const result = await getProductsPage({ sort, page });

  if (result.products.length === 0) {
    return (
      <p className="py-16 text-center text-muted-foreground">محصولی یافت نشد.</p>
    );
  }

  return (
    <>
      <CatalogToolbar basePath="/products" state={state} total={result.total} />
      <ProductGrid products={result.products} />
      <Pagination
        page={result.page}
        totalPages={result.totalPages}
        buildHref={(targetPage) =>
          buildCatalogHref("/products", { ...state, page: targetPage })
        }
      />
    </>
  );
}
