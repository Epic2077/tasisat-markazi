"use client";

import { useEffect, useRef, useState } from "react";
import { Check, ShoppingCart } from "lucide-react";
import { cn } from "@/lib/utils";

type AddToCartButtonProps = {
  productName: string;
  outOfStock?: boolean;
  size?: "default" | "large";
  className?: string;
};

/**
 * Add-to-cart action. The online cart lands in Phase 3; until then the button
 * gives honest feedback instead of silently doing nothing.
 */
export default function AddToCartButton({
  productName,
  outOfStock = false,
  size = "default",
  className,
}: AddToCartButtonProps) {
  const [feedback, setFeedback] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const sizeClass =
    size === "large"
      ? "h-10 px-4 text-sm sm:h-11 sm:px-6 sm:text-base"
      : "h-8 px-2 text-[11px] sm:h-9 sm:px-3 sm:text-sm";

  if (outOfStock) {
    return (
      <button
        type="button"
        disabled
        className={cn(
          "inline-flex items-center justify-center gap-1.5 rounded-xl bg-muted font-semibold text-muted-foreground",
          sizeClass,
          className,
        )}
      >
        ناموجود
      </button>
    );
  }

  function handleClick(event: React.MouseEvent<HTMLButtonElement>) {
    event.preventDefault();
    event.stopPropagation();
    setFeedback(true);
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => setFeedback(false), 2500);
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      title={productName}
      aria-live="polite"
      className={cn(
        "inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-primary font-semibold text-primary-foreground transition hover:bg-primary/85",
        sizeClass,
        className,
      )}
    >
      {feedback ? (
        <>
          <Check className="size-3.5 sm:size-4" />
          به‌زودی فعال می‌شود
        </>
      ) : (
        <>
          <ShoppingCart className="size-3.5 sm:size-4" />
          افزودن به سبد خرید
        </>
      )}
    </button>
  );
}
