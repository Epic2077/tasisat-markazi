import Link from "next/link";
import type { AppRoute } from "@/src/lib/routes";
import { MoveLeft } from "lucide-react";
import ProductGrid from "./ProductGrid";
import type { ProductCard as ProductCardData } from "@/src/services/catalog";

export default function ProductSection({
  title,
  href,
  products,
}: {
  title: string;
  href?: AppRoute;
  products: ProductCardData[];
}) {
  if (products.length === 0) return null;

  return (
    <section className="my-8">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-xl font-bold md:text-2xl">{title}</h2>
        {href && (
          <Link
            href={href}
            className="flex items-center gap-1 text-sm font-semibold text-accent"
          >
            مشاهده همه
            <MoveLeft className="size-4" />
          </Link>
        )}
      </div>
      <ProductGrid products={products} />
    </section>
  );
}
