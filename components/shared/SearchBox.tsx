"use client";

import { useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { Search } from "lucide-react";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "../ui/input-group";

type Suggestion = {
  products: { slug: string; name: string }[];
  categories: { slug: string; name: string }[];
};

interface SearchBoxProps {
  className?: string;
  placeholder?: string;
  defaultValue?: string;
}

export default function SearchBox({
  className,
  placeholder = "جستجو...",
  defaultValue = "",
}: SearchBoxProps) {
  const [query, setQuery] = useState(defaultValue);
  const [suggestion, setSuggestion] = useState<Suggestion | null>(null);
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const listId = useId();

  useEffect(() => {
    const value = query.trim();
    if (value.length < 2) {
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(
          `/api/search/suggest?q=${encodeURIComponent(value)}`,
          { signal: controller.signal },
        );
        if (!res.ok) return;
        const data = (await res.json()) as Suggestion;
        setSuggestion(data);
        if (data.products.length > 0 || data.categories.length > 0) {
          setOpen(true);
        }
      } catch {
        // Request aborted (typing continued) — ignore.
      }
    }, 200);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  useEffect(() => {
    function handleClick(event: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  const activeSuggestion = query.trim().length >= 2 ? suggestion : null;
  const hasResults =
    activeSuggestion !== null &&
    (activeSuggestion.products.length > 0 || activeSuggestion.categories.length > 0);
  const showDropdown = open && hasResults;

  return (
    <div ref={containerRef} className="relative w-full">
      <form action="/search" method="get" role="search">
        <InputGroup className={className}>
          <InputGroupInput
            name="q"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setOpen(false);
            }}
            onFocus={() => {
              if (hasResults) setOpen(true);
            }}
            placeholder={placeholder}
            autoComplete="off"
            aria-label="جستجوی محصولات"
            aria-controls={listId}
            aria-expanded={showDropdown}
          />
          <InputGroupAddon align="inline-end">
            <button type="submit" aria-label="جستجو" className="cursor-pointer">
              <Search className="size-4" />
            </button>
          </InputGroupAddon>
        </InputGroup>
      </form>

      {showDropdown && activeSuggestion && (
        <div
          id={listId}
          className="absolute left-0 right-0 top-full z-50 mt-1 rounded-lg border bg-popover p-2 text-sm text-popover-foreground shadow-lg"
        >
          {activeSuggestion.categories.length > 0 && (
            <div className="mb-2">
              <div className="px-2 pb-1 text-xs text-muted-foreground">دسته‌بندی‌ها</div>
              <ul>
                {activeSuggestion.categories.map((cat) => (
                  <li key={cat.slug}>
                    <Link
                      href={`/categories/${cat.slug}`}
                      onClick={() => setOpen(false)}
                      className="block rounded px-2 py-1.5 hover:bg-muted"
                    >
                      {cat.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {activeSuggestion.products.length > 0 && (
            <div>
              <div className="px-2 pb-1 text-xs text-muted-foreground">محصولات</div>
              <ul>
                {activeSuggestion.products.map((product) => (
                  <li key={product.slug}>
                    <Link
                      href={`/products/${product.slug}`}
                      onClick={() => setOpen(false)}
                      className="block rounded px-2 py-1.5 hover:bg-muted"
                    >
                      {product.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
