import type { Metadata } from "next";
import Banner from "@/components/home/banner";
import Categories from "@/components/home/Categories";
import ProductSection from "@/components/Products/ProductSection";
import SmallBanner from "@/components/shared/SmallBanner";
import { getHomeData } from "@/src/services/catalog";
import { buildMetadata } from "@/src/lib/seo";
import { siteConfig } from "@/src/lib/site";
import { Flame, Snowflake } from "lucide-react";

export const metadata: Metadata = buildMetadata({
  title: siteConfig.title,
  description: siteConfig.description,
  path: "/",
});

export default async function Home() {
  const { categories, newest, offers } = await getHomeData();

  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-4 md:px-8">
      <Banner />
      <Categories categories={categories} />

      <div className="grid gap-4 md:grid-cols-2">
        <SmallBanner
          src="/images/smallbanner2.png"
          title="گرمای مطبوع در خانه"
          description="انواع بخاری های برقی و گازی"
          buttonText="مشاهده همه"
          direction="right"
          href="/categories/heaters"
          icon={<Flame />}
        />
        <SmallBanner
          src="/images/smallbanner1.png"
          title="تابستان را خنک بمانید."
          description="انواع کولر های آبی با تخفیف ویژه"
          buttonText="مشاهده همه"
          direction="left"
          href="/categories/air-coolers"
          icon={<Snowflake />}
        />
      </div>

      <ProductSection title="پیشنهادهای ویژه" products={offers} />
      <ProductSection
        title="جدیدترین محصولات"
        href="/products"
        products={newest}
      />
    </main>
  );
}
