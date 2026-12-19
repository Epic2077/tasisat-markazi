import Image from "next/image";
import Link from "next/link";
import type { AppRoute } from "@/src/lib/routes";
import { formatToman } from "@/src/lib/money";
import { toPersianDigits } from "@/src/lib/persian";
import type { ProductCard as ProductCardData } from "@/src/services/catalog";
import AddToCartButton from "./AddToCartButton";
import { Badge } from "../ui/badge";

export default function ProductCard({ product }: { product: ProductCardData }) {
  const href: AppRoute = `/products/${product.slug}`;
  const brandHref: AppRoute | null = product.brandSlug
    ? `/brands/${product.brandSlug}`
    : null;
  const categoryHref: AppRoute | null = product.category
    ? `/categories/${product.category.slug}`
    : null;
  const hasDiscount =
    product.compareAtRial !== null &&
    product.priceRial !== null &&
    product.compareAtRial > product.priceRial;
  const discountPercent = hasDiscount
    ? Math.round((1 - product.priceRial! / product.compareAtRial!) * 100)
    : 0;

  return (
    <article className="group relative flex flex-col rounded-2xl border border-border/70 bg-card p-3 transition hover:shadow-lg sm:p-4">
      <Link
        href={href}
        className="absolute inset-0 z-10 rounded-2xl"
        aria-label={product.name}
      />

      <div className="relative mb-2 flex h-32 items-center justify-center overflow-hidden rounded-xl bg-muted/40 sm:mb-3 sm:h-44 md:h-52">
        {product.image ? (
          <Image
            src={product.image.key}
            alt={product.image.alt}
            fill
            sizes="(max-width: 640px) 50vw, (max-width: 1280px) 33vw, 25vw"
            className="object-contain p-2 transition duration-300 group-hover:scale-105 sm:p-3"
          />
        ) : (
          <span className="text-sm text-muted-foreground">بدون تصویر</span>
        )}
        {hasDiscount && (
          <span className="absolute right-1.5 top-1.5 rounded-full bg-destructive px-2 py-0.5 text-[10px] font-semibold text-white sm:right-2 sm:top-2 sm:px-2.5 sm:py-1 sm:text-xs">
            {toPersianDigits(discountPercent)}٪ تخفیف
          </span>
        )}
        {product.stock === "out_of_stock" && (
          <span className="absolute inset-x-0 bottom-0 bg-foreground/75 py-1 text-center text-[11px] text-background sm:text-xs">
            ناموجود
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col  ">
        <h3 className="line-clamp-2 min-h-10 text-sm font-bold leading-5 sm:min-h-12 sm:text-base sm:leading-6">
          {product.name}
        </h3>
        <div className="w-full h-10 flex items-center gap-2 overflow-hidden z-10">
          {brandHref && product.brandName && (
            <Link href={brandHref}>
              <Badge
                className="hover:bg-primary hover:text-primary-foreground duration-200 cursor-pointer"
                variant={"outline"}
              >
                {product.brandName}
              </Badge>
            </Link>
          )}
          {categoryHref && product.category && (
            <Link href={categoryHref}>
              <Badge
                className="hover:bg-primary hover:text-primary-foreground duration-200 cursor-pointer"
                variant={"outline"}
              >
                {product.category.name}
              </Badge>
            </Link>
          )}
        </div>

        <div className="mt-auto">
          {product.priceRial !== null ? (
            <div className="flex flex-wrap items-baseline gap-1.5 sm:gap-2">
              <span className="text-sm font-extrabold text-foreground sm:text-base">
                {formatToman(product.priceRial)}
              </span>
              {hasDiscount && (
                <s className="text-[11px] text-muted-foreground sm:text-xs">
                  {formatToman(product.compareAtRial!)}
                </s>
              )}
            </div>
          ) : (
            <span className="text-sm text-muted-foreground">
              قیمت: تماس بگیرید
            </span>
          )}
        </div>
        {product.stock === "low_stock" && (
          <span className="text-[11px] text-destructive sm:text-xs">
            تنها چند عدد باقی مانده
          </span>
        )}

        <div className="relative z-20 mt-1.5 sm:mt-2">
          <AddToCartButton
            productName={product.name}
            outOfStock={product.stock === "out_of_stock"}
            className="w-full"
          />
        </div>
      </div>
    </article>
  );
}
