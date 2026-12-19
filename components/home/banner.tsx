"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import Image from "next/image";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Badge } from "../ui/badge";
import type { AppRoute } from "@/src/lib/routes";

export type BannerSlide = {
  image: string;
  alt: string;
  badge: string;
  title: string;
  subtitle: string;
  ctaText: string;
  href: AppRoute;
  /** Which side of the slide the copy sits on (RTL: start = right). */
  align: "start" | "end";
  /** "light" = dark copy on a light artwork, "dark" = white copy on saturated artwork. */
  theme: "light" | "dark";
  overlayClass?: string;
};

const DEFAULT_SLIDES: BannerSlide[] = [
  {
    image: "/images/banner.png",
    alt: "گرمای دلپذیر در زمستان؛ انواع بخاری برقی و گازی",
    badge: "با کیفیت، مطمئن، اقتصادی",
    title: "گرمای دلپذیر در زمستان",
    subtitle: "انواع بخاری برقی و گازی با بهترین قیمت",
    ctaText: "مشاهده محصولات",
    href: "/categories/بخاری",
    align: "start",
    theme: "light",
  },
  {
    image: "/images/smallbanner1.png",
    alt: "تابستان را خنک بمانید؛ انواع کولر آبی با تخفیف ویژه",
    badge: "تخفیف ویژه تابستانه",
    title: "تابستان را خنک بمانید",
    subtitle: "انواع کولر آبی سلولزی با تخفیف ویژه",
    ctaText: "مشاهده کولرهای آبی",
    href: "/categories/water-cooler",
    align: "start",
    theme: "dark",
    overlayClass:
      "bg-gradient-to-l from-sky-700/60 via-sky-600/15 to-transparent",
  },
  {
    image: "/images/smallbanner2.png",
    alt: "گرمای مطمئن برای خانه شما؛ پکیج، رادیاتور و بخاری",
    badge: "گرمایش هوشمند",
    title: "گرمای مطمئن برای خانه شما",
    subtitle: "پکیج، رادیاتور و بخاری از برندهای معتبر",
    ctaText: "مشاهده محصولات گرمایشی",
    href: "/products",
    align: "end",
    theme: "dark",
    overlayClass:
      "bg-gradient-to-r from-orange-950/50 via-orange-900/15 to-transparent",
  },
];

const AUTOPLAY_INTERVAL_MS = 6000;

function subscribeReducedMotion(callback: () => void): () => void {
  const media = window.matchMedia("(prefers-reduced-motion: reduce)");
  media.addEventListener("change", callback);
  return () => media.removeEventListener("change", callback);
}

function getReducedMotion(): boolean {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function usePrefersReducedMotion(): boolean {
  return useSyncExternalStore(subscribeReducedMotion, getReducedMotion, () => false);
}

export default function Banner({ slides }: { slides?: BannerSlide[] }) {
  const activeSlides = slides && slides.length > 0 ? slides : DEFAULT_SLIDES;
  const total = activeSlides.length;
  // Track renders [lastClone, ...slides, firstClone] so the loop never jumps.
  const extended = [activeSlides[total - 1], ...activeSlides, activeSlides[0]];

  const [position, setPosition] = useState(1);
  const [animate, setAnimate] = useState(true);
  const [paused, setPaused] = useState(false);
  const reducedMotion = usePrefersReducedMotion();
  const navigationTick = useRef(0);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (paused || reducedMotion) return;
    const timer = setInterval(() => {
      setPosition((current) => current + 1);
    }, AUTOPLAY_INTERVAL_MS);
    return () => clearInterval(timer);
  }, [paused, reducedMotion, tick]);

  // After an animated jump to the clone, snap silently back to the real slide.
  useEffect(() => {
    if (animate) return;
    const frame = requestAnimationFrame(() => {
      requestAnimationFrame(() => setAnimate(true));
    });
    return () => cancelAnimationFrame(frame);
  }, [animate]);

  const handleTransitionEnd = (event: React.TransitionEvent<HTMLDivElement>) => {
    if (event.target !== event.currentTarget) return;
    if (event.propertyName !== "transform") return;

    if (position === total + 1) {
      setAnimate(false);
      setPosition(1);
    } else if (position === 0) {
      setAnimate(false);
      setPosition(total);
    }
  };

  const goNext = useCallback(() => {
    navigationTick.current += 1;
    setTick(navigationTick.current);
    setAnimate(true);
    setPosition((current) => (current >= total + 1 ? current : current + 1));
  }, [total]);

  const goPrev = useCallback(() => {
    navigationTick.current += 1;
    setTick(navigationTick.current);
    setAnimate(true);
    setPosition((current) => (current <= 0 ? current : current - 1));
  }, []);

  const goToSlide = (index: number) => {
    navigationTick.current += 1;
    setTick(navigationTick.current);
    setAnimate(true);
    setPosition(index + 1);
  };

  const activeIndex =
    position === 0 ? total - 1 : position === total + 1 ? 0 : position - 1;

  const touchStartX = useRef<number | null>(null);

  function handleTouchStart(event: React.TouchEvent<HTMLDivElement>) {
    touchStartX.current = event.touches[0]?.clientX ?? null;
    setPaused(true);
  }

  function handleTouchEnd(event: React.TouchEvent<HTMLDivElement>) {
    const startX = touchStartX.current;
    touchStartX.current = null;
    setPaused(false);
    if (startX === null) return;
    const endX = event.changedTouches[0]?.clientX ?? startX;
    const deltaX = endX - startX;
    if (Math.abs(deltaX) < 40) return;
    // Track is laid out left-to-right: swipe left reveals the next slide.
    if (deltaX < 0) goNext();
    else goPrev();
  }

  return (
    <section
      aria-roledescription="carousel"
      aria-label="بنرهای فروشگاه"
      className="relative overflow-hidden rounded-2xl"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      <div
        dir="ltr"
        className={`flex ${animate ? "transition-transform duration-700 ease-out" : ""}`}
        style={{ transform: `translateX(-${position * 100}%)` }}
        onTransitionEnd={handleTransitionEnd}
      >
        {extended.map((slide, index) => {
          const isDark = slide.theme === "dark";
          const isActive = index === position;
          return (
            <div
              key={`${slide.image}-${index}`}
              dir="rtl"
              aria-hidden={!isActive}
              className="relative h-64 w-full shrink-0 sm:h-72 md:h-96 lg:h-[440px]"
            >
              <Image
                src={slide.image}
                alt={slide.alt}
                fill
                loading="eager"
                priority={index === 1}
                sizes="(max-width: 1280px) 100vw, 1280px"
                className="object-cover"
              />
              {slide.overlayClass && (
                <div className={`absolute inset-0 ${slide.overlayClass}`} />
              )}
              <div
                className={`absolute inset-0 flex items-center px-4 sm:px-6 md:px-14 ${
                  slide.align === "end" ? "justify-end" : "justify-start"
                }`}
              >
                <div
                  className={`relative z-10 flex flex-col items-start gap-2 text-start sm:gap-3 md:gap-5 ${
                    slide.align === "end" ? "max-w-md" : "max-w-xl"
                  }`}
                >
                  <Badge
                    className={`border-2 px-2.5 py-1 text-[11px] font-bold sm:border-4 sm:px-4 sm:py-3 sm:text-sm md:px-5 md:py-4 md:text-base ${
                      isDark
                        ? "border-white/30 bg-white/95 text-foreground"
                        : "border-amber-100 bg-accent text-foreground"
                    }`}
                  >
                    {slide.badge}
                  </Badge>
                  <h2
                    className={`text-xl font-black leading-tight sm:text-3xl md:text-5xl ${
                      isDark ? "text-white drop-shadow" : "text-foreground"
                    }`}
                  >
                    {slide.title}
                  </h2>
                  <p
                    className={`text-sm font-bold sm:text-lg md:text-2xl ${
                      isDark ? "text-white/90" : "text-foreground/80"
                    }`}
                  >
                    {slide.subtitle}
                  </p>
                  <Link
                    href={slide.href}
                    className={`inline-flex h-9 items-center justify-center gap-1 rounded-3xl px-4 text-sm font-bold transition-colors sm:h-12 sm:px-6 sm:text-base md:h-14 md:text-lg ${
                      isDark
                        ? "bg-white text-foreground hover:bg-white/90"
                        : "bg-accent text-foreground hover:bg-accent/80"
                    }`}
                  >
                    {slide.ctaText}
                    <ChevronLeft className="size-4 sm:size-5" />
                  </Link>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <button
        type="button"
        onClick={goPrev}
        aria-label="اسلاید قبلی"
        className="absolute right-2 top-1/2 z-20 hidden size-10 -translate-y-1/2 items-center justify-center rounded-full bg-foreground/40 text-background transition hover:bg-foreground/60 sm:flex"
      >
        <ChevronRight className="size-5" />
      </button>
      <button
        type="button"
        onClick={goNext}
        aria-label="اسلاید بعدی"
        className="absolute left-2 top-1/2 z-20 hidden size-10 -translate-y-1/2 items-center justify-center rounded-full bg-foreground/40 text-background transition hover:bg-foreground/60 sm:flex"
      >
        <ChevronLeft className="size-5" />
      </button>

      <div className="absolute inset-x-0 bottom-3 z-20 flex justify-center gap-2 sm:bottom-4">
        {activeSlides.map((slide, index) => (
          <button
            key={slide.image}
            type="button"
            onClick={() => goToSlide(index)}
            aria-label={`نمایش اسلاید ${index + 1}`}
            aria-current={index === activeIndex ? "true" : undefined}
            className="flex size-3.5 items-center justify-center rounded-full bg-background/90 shadow"
          >
            {index === activeIndex && (
              <span className="size-2 rounded-full bg-accent" />
            )}
          </button>
        ))}
      </div>
    </section>
  );
}
