import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import type { AppRoute } from "@/src/lib/routes";

interface CategoriesCardProps {
  icon: LucideIcon;
  iconTone: string;
  title: string;
  href: AppRoute;
}

export default function CategoriesCard({
  icon: Icon,
  iconTone,
  title,
  href,
}: CategoriesCardProps) {
  return (
    <Link
      href={href}
      className="group flex w-full items-center justify-center border-l-2 border-border/50 px-2 py-5 transition-colors hover:bg-card/60"
    >
      <div className="flex flex-col items-center justify-center gap-3">
        <div
          className={`relative flex size-16 items-center justify-center rounded-2xl bg-gradient-to-br ${iconTone} text-white shadow-md ring-1 ring-black/5 transition-all duration-300 group-hover:-translate-y-1 group-hover:scale-105 group-hover:shadow-lg sm:size-[68px]`}
        >
          <Icon className="size-7 stroke-[1.8] sm:size-8" />
        </div>
        <h2 className="text-sm font-bold transition-colors group-hover:text-accent sm:text-base">
          {title}
        </h2>
      </div>
    </Link>
  );
}
