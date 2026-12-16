import Image from "next/image";
import Link from "next/link";
import type { AppRoute } from "@/src/lib/routes";

interface CategoriesCardProps {
  ImageSrc: string;
  title: string;
  href: AppRoute;
}

export default function CategoriesCard({
  ImageSrc,
  title,
  href,
}: CategoriesCardProps) {
  return (
    <Link
      href={href}
      className="flex w-full items-center justify-center border-l-2 border-border/50 px-2 py-4"
    >
      <div className="flex flex-col items-center justify-center gap-3 transition duration-200 hover:scale-105">
        <div className="relative flex size-20 items-center justify-center rounded-full bg-transparent">
          <Image src={ImageSrc} alt={title} fill sizes="80px" className="object-contain" />
        </div>
        <h2 className="text-base font-bold">{title}</h2>
      </div>
    </Link>
  );
}
