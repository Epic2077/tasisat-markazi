import Image from "next/image";
import Link from "next/link";
import type { AppRoute } from "@/src/lib/routes";
import { formatToman } from "@/src/lib/money";
import { toPersianDigits } from "@/src/lib/persian";
import type { ProductCard as ProductCardData } from "@/src/services/catalog";
import AddToCartButton from "./AddToCartButton";

export default function ProductCard({ product }: { product: ProductCardData }) {
  const href: AppRoute = `/products/${product.slug}`;
  const hasDiscount =
    product.compareAtRial !== null &&
    product.priceRial !== null &&
    product.compareAtRial > product.priceRial;
  const discountPercent = hasDiscount
    ? Math.round((1 - product.priceRial! / product.compareAtRial!) * 100)
    : 0;

  return (
    <article className="group relative flex flex-col rounded-2xl border border-border/70 bg-card p-4 transition hover:shadow-lg">
      <Link
        href={href}
        className="absolute inset-0 z-10 rounded-2xl"
        aria-label={product.name}
      />

      <div className="relative mb-3 flex h-44 items-center justify-center overflow-hidden rounded-xl bg-muted/40 md:h-52">
        {product.image ? (
          <Image
            src={product.image.key}
            alt={product.image.alt}
            fill
            sizes="(max-width: 640px) 50vw, (max-width: 1280px) 33vw, 25vw"
            className="object-contain p-3 transition duration-300 group-hover:scale-105"
          />
        ) : (
          <span className="text-sm text-muted-foreground">بدون تصویر</span>
        )}
        {hasDiscount && (
          <span className="absolute right-2 top-2 rounded-full bg-destructive px-2.5 py-1 text-xs font-semibold text-white">
            {toPersianDigits(discountPercent)}٪ تخفیف
          </span>
        )}
        {product.stock === "out_of_stock" && (
          <span className="absolute inset-x-0 bottom-0 bg-foreground/75 py-1 text-center text-xs text-background">
            ناموجود
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col gap-2">
        <span className="truncate text-xs text-muted-foreground">
          {[product.brandName, product.category?.name].filter(Boolean).join(" · ")}
        </span>
        <h3 className="line-clamp-2 min-h-12 font-bold leading-6">{product.name}</h3>

        <div className="mt-auto">
          {product.priceRial !== null ? (
            <div className="flex flex-wrap items-baseline gap-2">
              <span className="font-extrabold text-foreground">
                {formatToman(product.priceRial)}
              </span>
              {hasDiscount && (
                <s className="text-xs text-muted-foreground">
                  {formatToman(product.compareAtRial!)}
                </s>
              )}
            </div>
          ) : (
            <span className="text-sm text-muted-foreground">قیمت: تماس بگیرید</span>
          )}
        </div>
        {product.stock === "low_stock" && (
          <span className="text-xs text-destructive">تنها چند عدد باقی مانده</span>
        )}

        <div className="relative z-20 mt-2">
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
