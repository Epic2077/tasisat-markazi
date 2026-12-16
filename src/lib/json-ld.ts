import { absoluteUrl, siteConfig } from "@/src/lib/site";
import type { ProductPageData } from "@/src/services/catalog";

export type JsonLd = Record<string, unknown>;

const CONTEXT = "https://schema.org";

export function organizationJsonLd(): JsonLd {
  return {
    "@context": CONTEXT,
    "@type": "Organization",
    name: siteConfig.name,
    url: siteConfig.url,
    logo: absoluteUrl(siteConfig.logoPath),
    contactPoint: {
      "@type": "ContactPoint",
      telephone: siteConfig.phone,
      contactType: "sales",
      areaServed: "IR",
      availableLanguage: ["fa"],
    },
  };
}

export function websiteJsonLd(): JsonLd {
  return {
    "@context": CONTEXT,
    "@type": "WebSite",
    name: siteConfig.name,
    url: siteConfig.url,
    inLanguage: "fa-IR",
    potentialAction: {
      "@type": "SearchAction",
      target: `${siteConfig.url}/search?q={search_term_string}`,
      "query-input": "required name=search_term_string",
    },
  };
}

export function breadcrumbJsonLd(
  items: { name: string; href: string }[],
): JsonLd {
  return {
    "@context": CONTEXT,
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: absoluteUrl(item.href),
    })),
  };
}

const STOCK_TO_AVAILABILITY: Record<ProductPageData["variants"][number]["stock"], string> = {
  in_stock: "https://schema.org/InStock",
  low_stock: "https://schema.org/LimitedAvailability",
  out_of_stock: "https://schema.org/OutOfStock",
};

/**
 * Product structured data derived strictly from visible product data.
 * Ratings/reviews are omitted because the platform has no reviews yet —
 * structured data must never fabricate them.
 */
export function productJsonLd(product: ProductPageData): JsonLd {
  const defaultVariant = product.variants[0];
  const price = defaultVariant?.priceRial ?? null;
  const url = absoluteUrl(`/products/${product.slug}`);

  const data: JsonLd = {
    "@context": CONTEXT,
    "@type": "Product",
    name: product.name,
    sku: product.sku,
    url,
    ...(product.shortDescription ? { description: product.shortDescription } : {}),
    ...(product.brand ? { brand: { "@type": "Brand", name: product.brand.name } } : {}),
    ...(product.images.length > 0
      ? { image: product.images.map((img) => absoluteUrl(img.key)) }
      : {}),
  };

  if (price !== null && defaultVariant) {
    data.offers = {
      "@type": "Offer",
      url,
      priceCurrency: "IRR",
      price: String(price),
      availability: STOCK_TO_AVAILABILITY[defaultVariant.stock],
      itemCondition: "https://schema.org/NewCondition",
    };
  }

  return data;
}

export function faqJsonLd(faqs: { question: string; answer: string }[]): JsonLd {
  return {
    "@context": CONTEXT,
    "@type": "FAQPage",
    mainEntity: faqs.map((faq) => ({
      "@type": "Question",
      name: faq.question,
      acceptedAnswer: { "@type": "Answer", text: faq.answer },
    })),
  };
}

export function itemListJsonLd(
  items: { name: string; href: string }[],
): JsonLd {
  return {
    "@context": CONTEXT,
    "@type": "ItemList",
    numberOfItems: items.length,
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      url: absoluteUrl(item.href),
    })),
  };
}
