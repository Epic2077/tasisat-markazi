export const siteConfig = {
  name: "تاسیسات مرکزی",
  title: "تاسیسات مرکزی | فروشگاه تاسیسات گرمایشی و سرمایشی",
  description:
    "فروشگاه اینترنتی تاسیسات مرکزی؛ خرید بخاری، کولر آبی، اسپیلت، پکیج، رادیاتور و حوله خشک‌کن با قیمت مناسب و ارسال سریع به سراسر کشور.",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
  phone: "021-12345678",
  phoneDisplay: "۰۲۱-۱۲۳۴۵۶۷۸",
  locale: "fa_IR",
  currency: "IRR",
  logoPath: "/tasisatmarkazi.png",
  ogImagePath: "/images/banner.png",
} as const;

export function absoluteUrl(path: string): string {
  const base = siteConfig.url.replace(/\/$/, "");
  return path.startsWith("http") ? path : `${base}${path.startsWith("/") ? "" : "/"}${path}`;
}
