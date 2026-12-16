import Image from "next/image";
import Link from "next/link";
import type { AppRoute } from "@/src/lib/routes";
import { ChevronLeft } from "lucide-react";

interface SmallBannerProps {
  title: string;
  description?: string;
  src: string;
  direction: "left" | "right";
  href: AppRoute;
  buttonText: string;
  icon?: React.ReactNode;
}

export default function SmallBanner({
  title,
  description,
  src,
  direction,
  href,
  buttonText,
  icon,
}: SmallBannerProps) {
  return (
    <div
      className={`relative flex ${direction === "left" ? "flex-row" : "flex-row-reverse"} my-5 h-48 items-center justify-between overflow-hidden rounded-3xl bg-secondary px-6 shadow-[0px_0px_50px_rgba(0,0,0,0.15)] md:h-56`}
    >
      <Image
        src={src}
        alt={title}
        fill
        sizes="(max-width: 768px) 100vw, 50vw"
        className="rounded-3xl object-cover"
      />
      <div
        className={`relative z-1 flex flex-col gap-2 text-background ${direction === "left" ? "text-right" : "text-left"}`}
      >
        {icon && (
          <span
            className={`flex-shrink-0 ${direction === "left" ? "ml-auto" : "mr-auto"}  items-center justify-center rounded-full text-background`}
          >
            {icon}
          </span>
        )}

        <h2 className="text-xl font-bold md:text-2xl">{title}</h2>
        {description && <p className="text-sm">{description}</p>}
        <Link
          href={href}
          className={`mt-2 inline-flex h-9 w-40 items-center justify-center gap-1 rounded-full bg-background text-sm font-medium text-foreground transition-colors hover:bg-background/80 ${direction === "left" ? "ml-auto" : "mr-auto"}`}
        >
          {buttonText}
          <ChevronLeft className="size-4" />
        </Link>
      </div>
    </div>
  );
}
