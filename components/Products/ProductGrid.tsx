import ProductCard from "./ProductCard";
import type { ProductCard as ProductCardData } from "@/src/services/catalog";

export default function ProductGrid({
  products,
}: {
  products: ProductCardData[];
}) {
  return (
    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {products.map((product) => (
        <ProductCard key={product.id} product={product} />
      ))}
    </div>
  );
}
