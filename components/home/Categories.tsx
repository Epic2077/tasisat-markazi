import Link from "next/link";
import {
  Bath,
  Filter,
  Flame,
  Grid2X2,
  Heater,
  ShowerHead,
  Snowflake,
  Sparkles,
  Thermometer,
  Wind,
  Wrench,
  Zap,
  type LucideIcon,
} from "lucide-react";
import CategoriesCard from "./CategoriesCard";
import type { HomeCategory } from "@/src/services/catalog";

const CATEGORY_VISUALS: Record<string, { icon: LucideIcon; tone: string }> = {
  "water-heater": { icon: ShowerHead, tone: "from-sky-500 to-cyan-400" },
  "بخاری": { icon: Flame, tone: "from-orange-500 to-amber-400" },
  package: { icon: Heater, tone: "from-amber-500 to-orange-400" },
  "water-refinery": { icon: Filter, tone: "from-teal-500 to-emerald-400" },
  "جاروبرقی-مرکزی": { icon: Wind, tone: "from-indigo-500 to-violet-400" },
  "towel-dryer": { icon: Bath, tone: "from-rose-500 to-pink-400" },
  radiator: { icon: Thermometer, tone: "from-red-500 to-orange-400" },
  "سرمایشی": { icon: Snowflake, tone: "from-blue-500 to-sky-400" },
  "فیلتر-مغناطیسی": { icon: Sparkles, tone: "from-slate-600 to-slate-400" },
  accessories: { icon: Wrench, tone: "from-purple-500 to-indigo-400" },
  "موتور-برق": { icon: Zap, tone: "from-yellow-500 to-amber-500" },
};

const FALLBACK_VISUAL = {
  icon: Grid2X2,
  tone: "from-primary to-primary/70",
};

export default function Categories({
  categories,
}: {
  categories: HomeCategory[];
}) {
  if (categories.length === 0) return null;

  return (
    <div className="mt-5 flex w-full flex-wrap items-stretch justify-between overflow-hidden rounded-3xl border border-border/10 bg-secondary shadow-[0px_0px_50px_rgba(0,0,0,0.12)]">
      {categories.map((category) => {
        const visual = CATEGORY_VISUALS[category.slug] ?? FALLBACK_VISUAL;
        return (
          <div key={category.slug} className="flex w-1/2 sm:w-1/3 lg:w-auto lg:flex-1">
            <CategoriesCard
              icon={visual.icon}
              iconTone={visual.tone}
              title={category.name}
              href={`/categories/${category.slug}`}
            />
          </div>
        );
      })}
      <Link
        href="/products"
        className="group flex w-full flex-col items-center justify-center gap-3 px-6 py-5 transition-colors hover:bg-card/60 sm:w-auto"
      >
        <div className="flex size-16 items-center justify-center rounded-2xl bg-gradient-to-br from-primary to-primary/70 text-primary-foreground shadow-md ring-1 ring-black/5 transition-all duration-300 group-hover:-translate-y-1 group-hover:scale-105 group-hover:shadow-lg sm:size-[68px]">
          <Grid2X2 className="size-7 stroke-[1.8] sm:size-8" />
        </div>
        <p className="text-sm font-bold transition-colors group-hover:text-accent sm:text-base">
          مشاهده همه
        </p>
      </Link>
    </div>
  );
}
