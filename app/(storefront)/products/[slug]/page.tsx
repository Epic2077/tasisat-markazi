import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BadgeCheck, Phone, ShieldCheck, Truck } from "lucide-react";
import Breadcrumbs from "@/components/shared/Breadcrumbs";
import JsonLd from "@/components/shared/JsonLd";
import ProductGallery from "@/components/Products/ProductGallery";
import ProductGrid from "@/components/Products/ProductGrid";
import AddToCartButton from "@/components/Products/AddToCartButton";
import { getProductPage, type ProductPageData } from "@/src/services/catalog";
import { getSitemapData } from "@/src/services/seo";
import { buildMetadata } from "@/src/lib/seo";
import { decodeRouteParam } from "@/src/lib/routes";
import { formatToman } from "@/src/lib/money";
import { toPersianDigits } from "@/src/lib/persian";
import { siteConfig } from "@/src/lib/site";
import {
  breadcrumbJsonLd,
  faqJsonLd,
  productJsonLd,
} from "@/src/lib/json-ld";

export async function generateStaticParams() {
  const { products } = await getSitemapData();
  return products.map((product) => ({ slug: product.slug }));
}

export async function generateMetadata({
  params,
}: PageProps<"/products/[slug]">): Promise<Metadata> {
  const slug = decodeRouteParam((await params).slug);
  const product = await getProductPage(slug);
  if (!product) {
    return { title: { absolute: `محصول یافت نشد | ${siteConfig.name}` } };
  }

  return buildMetadata({
    title: `${product.name} | ${siteConfig.name}`,
    description:
      product.shortDescription ??
      `${product.name}${product.brand ? ` از ${product.brand.name}` : ""} — خرید با قیمت مناسب از ${siteConfig.name}.`,
    path: `/products/${product.slug}`,
    seo: product.seo,
    image: product.images[0]
      ? { url: product.images[0].key, alt: product.images[0].alt }
      : undefined,
  });
}

// Await params at the page level so unknown slugs return a real HTTP 404
// (serving an App Shell first would return 200 — a soft 404 for crawlers).
export default async function ProductPage(props: PageProps<"/products/[slug]">) {
  const slug = decodeRouteParam((await props.params).slug);
  const product = await getProductPage(slug);
  if (!product) notFound();
  return <ProductDetail product={product} />;
}

const STOCK_TEXT = {
  in_stock: "موجود در انبار",
  low_stock: "تعداد محدود",
  out_of_stock: "ناموجود",
} as const;

const STOCK_CLASS = {
  in_stock: "text-emerald-600",
  low_stock: "text-destructive",
  out_of_stock: "text-muted-foreground",
} as const;

function ProductDetail({ product }: { product: ProductPageData }) {
  const primaryVariant = product.variants[0] ?? null;
  const hasDiscount =
    primaryVariant !== null &&
    primaryVariant.compareAtRial !== null &&
    primaryVariant.compareAtRial > primaryVariant.priceRial;
  const discountPercent =
    hasDiscount && primaryVariant
      ? Math.round(
          (1 - primaryVariant.priceRial / primaryVariant.compareAtRial!) * 100,
        )
      : 0;

  const jsonLd: Record<string, unknown>[] = [
    productJsonLd(product),
    breadcrumbJsonLd(product.breadcrumbs),
  ];
  if (product.faqs.length > 0) jsonLd.push(faqJsonLd(product.faqs));

  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-6 md:px-8">
      <JsonLd data={jsonLd} />
      <div className="mb-5">
        <Breadcrumbs items={product.breadcrumbs} />
      </div>

      <div className="grid gap-5 sm:gap-8 lg:grid-cols-2">
        <ProductGallery name={product.name} images={product.images} />

        <div className="space-y-5">
          <div className="flex flex-wrap items-center gap-2 text-sm">
            {product.brand && (
              <Link
                href={`/brands/${product.brand.slug}`}
                className="rounded-full bg-muted px-3 py-1 font-semibold transition-colors hover:bg-primary hover:text-primary-foreground"
              >
                {product.brand.name}
              </Link>
            )}
            {product.categories.map((category) => (
              <Link
                key={category.slug}
                href={`/categories/${category.slug}`}
                className="rounded-full border border-border px-3 py-1 text-muted-foreground hover:border-accent hover:text-accent"
              >
                {category.name}
              </Link>
            ))}
          </div>

          <h1 className="text-xl font-black leading-relaxed sm:text-2xl md:text-3xl">
            {product.name}
          </h1>

          {product.shortDescription && (
            <p className="leading-7 text-muted-foreground">
              {product.shortDescription}
            </p>
          )}

          <div className="rounded-2xl border border-border/70 bg-card p-4 space-y-3">
            {primaryVariant ? (
              <>
                <div className="flex flex-wrap items-baseline gap-3">
                  <span className="text-xl font-extrabold text-foreground sm:text-2xl">
                    {formatToman(primaryVariant.priceRial)}
                  </span>
                  {hasDiscount && (
                    <>
                      <s className="text-muted-foreground">
                        {formatToman(primaryVariant.compareAtRial!)}
                      </s>
                      <span className="rounded-full bg-destructive px-2.5 py-1 text-xs font-semibold text-white">
                        {toPersianDigits(discountPercent)}٪ تخفیف
                      </span>
                    </>
                  )}
                </div>
                <p className={`text-sm font-semibold ${STOCK_CLASS[primaryVariant.stock]}`}>
                  {STOCK_TEXT[primaryVariant.stock]}
                </p>
              </>
            ) : (
              <p className="text-muted-foreground">قیمت: تماس بگیرید</p>
            )}

            <div className="flex flex-wrap items-center gap-3">
              <AddToCartButton
                productName={product.name}
                outOfStock={primaryVariant?.stock === "out_of_stock"}
                size="large"
              />
              <a
                href={`tel:${siteConfig.phone}`}
                className="inline-flex h-11 items-center gap-2 rounded-xl bg-accent px-5 text-sm font-bold text-foreground transition hover:bg-accent/80"
              >
                <Phone className="size-4" />
                سفارش تلفنی: {toPersianDigits(siteConfig.phone)}
              </a>
            </div>
          </div>

          {product.variants.length > 1 && (
            <div className="space-y-2">
              <h2 className="font-bold">مدل‌ها</h2>
              <ul className="space-y-2">
                {product.variants.map((variant) => {
                  const label =
                    Object.values(variant.attributes).join(" / ") || variant.sku;
                  return (
                    <li
                      key={variant.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border/70 bg-card px-4 py-3 text-sm"
                    >
                      <span className="font-semibold">{label}</span>
                      <span className="flex items-center gap-3">
                        <span className={`text-xs ${STOCK_CLASS[variant.stock]}`}>
                          {STOCK_TEXT[variant.stock]}
                        </span>
                        <span className="font-bold">
                          {formatToman(variant.priceRial)}
                        </span>
                      </span>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}

          <ul className="grid gap-2 text-sm text-muted-foreground">
            {product.warrantyInfo && (
              <li className="flex items-center gap-2">
                <ShieldCheck className="size-4 text-accent" />
                {product.warrantyInfo}
              </li>
            )}
            {product.shippingInfo && (
              <li className="flex items-center gap-2">
                <Truck className="size-4 text-accent" />
                {product.shippingInfo}
              </li>
            )}
            <li className="flex items-center gap-2">
              <BadgeCheck className="size-4 text-accent" />
              کد کالا: {product.sku}
            </li>
          </ul>
        </div>
      </div>

      {(product.specs.length > 0 || product.brand) && (
        <section className="mt-10">
          <h2 className="mb-4 text-xl font-bold">مشخصات فنی</h2>
          <div className="overflow-hidden rounded-2xl border border-border/70 bg-card">
            <dl className="divide-y divide-border/70 text-sm">
              {product.brand && (
                <div className="flex gap-3 px-3 py-2.5 sm:gap-4 sm:px-4 sm:py-3">
                  <dt className="w-28 shrink-0 text-muted-foreground sm:w-40">برند</dt>
                  <dd className="font-medium">{product.brand.name}</dd>
                </div>
              )}
              <div className="flex gap-3 px-3 py-2.5 sm:gap-4 sm:px-4 sm:py-3">
                <dt className="w-28 shrink-0 text-muted-foreground sm:w-40">کد کالا (SKU)</dt>
                <dd className="font-medium">{product.sku}</dd>
              </div>
              {product.specs.map((spec) => (
                <div key={spec.name} className="flex gap-3 px-3 py-2.5 sm:gap-4 sm:px-4 sm:py-3">
                  <dt className="w-28 shrink-0 text-muted-foreground sm:w-40">{spec.name}</dt>
                  <dd className="font-medium">{spec.value}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>
      )}

      {product.longDescription && (
        <section className="mt-10">
          <h2 className="mb-3 text-xl font-bold">معرفی محصول</h2>
          <p className="max-w-4xl leading-8 text-muted-foreground">
            {product.longDescription}
          </p>
        </section>
      )}

      {product.faqs.length > 0 && (
        <section className="mt-10">
          <h2 className="mb-4 text-xl font-bold">پرسش‌های متداول</h2>
          <div className="max-w-4xl space-y-2">
            {product.faqs.map((faq) => (
              <details
                key={faq.question}
                className="rounded-xl border border-border/70 bg-card px-4 py-3"
              >
                <summary className="cursor-pointer font-semibold">
                  {faq.question}
                </summary>
                <p className="mt-2 text-sm leading-7 text-muted-foreground">
                  {faq.answer}
                </p>
              </details>
            ))}
          </div>
        </section>
      )}

      {product.related.length > 0 && (
        <section className="mt-12">
          <h2 className="mb-4 text-xl font-bold">محصولات مرتبط</h2>
          <ProductGrid products={product.related} />
        </section>
      )}
    </main>
  );
}
