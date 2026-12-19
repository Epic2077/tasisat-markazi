import type { Metadata } from "next";
import { Vazirmatn } from "next/font/google";
import "../globals.css";
import Header from "@/components/layout/Header";
import Navigation from "@/components/layout/Navigation";
import Footer from "@/components/layout/Footer";
import JsonLd from "@/components/shared/JsonLd";
import { getNavMenu } from "@/src/services/catalog";
import { getFooterMenuLinks, getHeaderMenuLinks } from "@/src/services/content";
import { organizationJsonLd, websiteJsonLd } from "@/src/lib/json-ld";
import { siteConfig } from "@/src/lib/site";

const vazirMatn = Vazirmatn({
  variable: "--font-vazir-matn",
  subsets: ["arabic"],
});

export const metadata: Metadata = {
  metadataBase: new URL(siteConfig.url),
  title: {
    default: siteConfig.title,
    template: `%s | ${siteConfig.name}`,
  },
  description: siteConfig.description,
  applicationName: siteConfig.name,
  openGraph: {
    type: "website",
    locale: siteConfig.locale,
    siteName: siteConfig.name,
    title: siteConfig.title,
    description: siteConfig.description,
  },
  robots: { index: true, follow: true },
};

export default async function StorefrontLayout({ children }: { children: React.ReactNode }) {
  const [navMenu, headerLinks, footerLinks] = await Promise.all([
    getNavMenu(),
    getHeaderMenuLinks(),
    getFooterMenuLinks(),
  ]);
  const categories = navMenu.map(({ slug, name }) => ({ slug, name }));

  return (
    <html
      lang="fa"
      dir="rtl"
      className={`${vazirMatn.variable} h-full antialiased vazir-matn`}
    >
      <body className="flex min-h-full flex-col bg-background text-foreground">
        <div className="sticky top-0 z-40 w-full">
          <Header />
          <Navigation menu={navMenu} links={headerLinks} />
        </div>
        <div className="flex-1">{children}</div>
        <Footer categories={categories} links={footerLinks} />
        <JsonLd data={[organizationJsonLd(), websiteJsonLd()]} />
      </body>
    </html>
  );
}
