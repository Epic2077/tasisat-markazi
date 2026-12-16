"use client";

import Image from "next/image";
import { useState } from "react";

export default function ProductGallery({
  name,
  images,
}: {
  name: string;
  images: { key: string; alt: string }[];
}) {
  const [activeIndex, setActiveIndex] = useState(0);

  if (images.length === 0) {
    return (
      <div className="flex aspect-square items-center justify-center rounded-2xl border bg-muted/40 text-muted-foreground">
        بدون تصویر
      </div>
    );
  }

  const active = images[Math.min(activeIndex, images.length - 1)];

  return (
    <div>
      <div className="relative aspect-square overflow-hidden rounded-2xl border bg-card">
        <Image
          src={active.key}
          alt={active.alt || name}
          fill
          priority
          sizes="(max-width: 1024px) 100vw, 50vw"
          className="object-contain p-6"
        />
      </div>
      {images.length > 1 && (
        <div className="mt-3 flex flex-wrap gap-2">
          {images.map((image, index) => (
            <button
              key={`${image.key}-${index}`}
              type="button"
              onClick={() => setActiveIndex(index)}
              aria-label={`تصویر ${index + 1}`}
              aria-pressed={index === activeIndex}
              className={`relative size-16 overflow-hidden rounded-lg border bg-card ${index === activeIndex ? "border-accent ring-2 ring-accent/40" : "border-border"}`}
            >
              <Image
                src={image.key}
                alt=""
                fill
                sizes="64px"
                className="object-contain p-1"
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
