import Link from "next/link";
import { Grid2X2 } from "lucide-react";
import CategoriesCard from "./CategoriesCard";
import type { HomeCategory } from "@/src/services/catalog";

export default function Categories({
  categories,
}: {
  categories: HomeCategory[];
}) {
  if (categories.length === 0) return null;

  return (
    <div className="mt-5 flex w-full flex-wrap items-stretch justify-between rounded-3xl border border-border/10 bg-secondary shadow-[0px_0px_50px_rgba(0,0,0,0.12)]">
      {categories.map((category) => (
        <div key={category.slug} className="flex w-1/2 sm:w-1/3 lg:w-auto lg:flex-1">
          <CategoriesCard
            ImageSrc={category.imageKey ?? "/images/other.png"}
            title={category.name}
            href={`/categories/${category.slug}`}
          />
        </div>
      ))}
      <Link
        href="/products"
        className="flex flex-col items-center justify-center gap-2 px-6 py-4 transition hover:scale-105"
      >
        <div className="flex size-14 items-center justify-center rounded-full bg-foreground/10">
          <Grid2X2 className="size-6 text-foreground" />
        </div>
        <p className="text-base font-bold">مشاهده همه</p>
      </Link>
    </div>
  );
}
