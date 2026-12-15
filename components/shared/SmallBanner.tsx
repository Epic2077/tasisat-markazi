import Image from "next/image";
import { Button } from "../ui/button";
import { ChevronLeft } from "lucide-react";

interface SmallBannerProps {
  title: string;
  description?: string;
  src: string;
  direction: "left" | "right";
  href: string;
  buttonText: string;
}

export default function SmallBanner({
  title,
  description,
  src,
  direction,
  href,
  buttonText,
}: SmallBannerProps) {
  return (
    <div
      className={`relative flex ${direction === "left" ? "flex-row" : "flex-row-reverse"} px-6 items-center justify-between rounded-3xl bg-secondary shadow-[0px_0px_50px_rgba(0,0,0,0.25)] w-full h-58 my-10  mt-5 `}
    >
      <Image src={src} alt={title} fill className="object-cover rounded-3xl" />
      <div
        className={`flex flex-col gap-2 mt-10 z-1 text-background text-${direction === "left" ? "right" : "left"}`}
      >
        <h2 className="font-bold text-2xl">{title}</h2>
        {description && <p className="text-sm">{description}</p>}
        <Button
          className={`w-full rounded-full bg-background text-foreground flex items-center mt-2 max-w-40 ${direction === "left" ? "ml-auto" : "mr-auto"} hover:bg-background/80 duration-200`}
          variant="outline"
        >
          <a
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center "
          >
            {buttonText}
            <ChevronLeft className={`size-5 mr-2 `} />
          </a>
        </Button>
      </div>
    </div>
  );
}
