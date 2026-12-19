import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { after } from "next/server";
import SearchBox from "@/components/shared/SearchBox";
import ProductGrid from "@/components/Products/ProductGrid";
import { ProductGridSkeleton } from "@/components/catalog/CatalogSkeleton";
import { getNavCategories, searchProducts } from "@/src/services/catalog";
import { logSearchQuery } from "@/src/repositories/search";
import { toPersianDigits } from "@/src/lib/persian";

export const metadata: Metadata = {
  title: "جستجو",
  robots: { index: false, follow: true },
};

export default function SearchPage(props: PageProps<"/search">) {
  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-6 md:px-8">
      <Suspense fallback={<ProductGridSkeleton />}>
        <SearchContent searchParams={props.searchParams} />
      </Suspense>
    </main>
  );
}

async function SearchContent({
  searchParams,
}: Pick<PageProps<"/search">, "searchParams">) {
  const params = await searchParams;
  const rawQuery = Array.isArray(params.q) ? params.q[0] : params.q;
  const query = (rawQuery ?? "").trim();

  const [result, categories] = await Promise.all([
    query ? searchProducts(query) : Promise.resolve(null),
    getNavCategories(),
  ]);

  if (result) {
    // Best-effort search logging (no-result capture) after the response is sent.
    after(async () => {
      await logSearchQuery(
        result.query,
        result.normalizedQuery,
        result.total,
      );
    });
  }

  return (
    <>
      <h1 className="mb-4 text-xl font-bold sm:text-2xl">جستجوی محصولات</h1>
      <div className="mb-6 max-w-xl">
        <SearchBox
          defaultValue={query}
          placeholder="نام محصول، برند یا دسته‌بندی..."
          className="h-11 border-input bg-card px-3"
        />
      </div>

      {!query && (
        <div className="rounded-2xl border border-dashed border-border p-8 text-center text-muted-foreground">
          عبارت مورد نظر خود را جستجو کنید.
        </div>
      )}

      {result && result.total > 0 && (
        <>
          <p className="mb-3 text-sm text-muted-foreground">
            {toPersianDigits(result.total)} نتیجه برای «{query}»
          </p>

          {result.categories.length > 0 && (
            <div className="mb-5 flex flex-wrap gap-2">
              {result.categories.map((category) => (
                <Link
                  key={category.slug}
                  href={`/categories/${category.slug}`}
                  className="rounded-full border border-border px-3 py-1 text-sm hover:border-accent hover:text-accent"
                >
                  {category.name}
                </Link>
              ))}
            </div>
          )}

          <ProductGrid products={result.products} />
        </>
      )}

      {result && result.total === 0 && (
        <div className="rounded-2xl border border-dashed border-border p-8 text-center">
          <p className="mb-4 text-muted-foreground">
            نتیجه‌ای برای «{query}» پیدا نشد.
          </p>
          <p className="mb-3 text-sm font-semibold">
            یا یکی از دسته‌بندی‌های محبوب را ببینید:
          </p>
          <div className="flex flex-wrap justify-center gap-2">
            {categories.map((category) => (
              <Link
                key={category.slug}
                href={`/categories/${category.slug}`}
                className="rounded-full border border-border px-3 py-1 text-sm hover:border-accent hover:text-accent"
              >
                {category.name}
              </Link>
            ))}
          </div>
        </div>
      )}
    </>
  );
}
