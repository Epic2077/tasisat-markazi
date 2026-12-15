import Banner from "@/components/home/banner";
import Categories from "@/components/home/Categories";
import HomeProductCard from "@/components/Products/HomeProductCard";
import SmallBanner from "@/components/shared/SmallBanner";
import { Flame, MoveLeft } from "lucide-react";
import Link from "next/link";

export default function Home() {
  return (
    <div className="min-w-screen">
      <main className="px-8">
        <Banner />
        <Categories />
        <div className="flex gap-4">
          <SmallBanner
            src="/images/smallbanner2.png"
            title="گرمای مطبوع در خانه"
            description="انواع بخاری های برقی و گازی"
            buttonText="مشاهده همه"
            direction="right"
            href="/products"
          />
          <SmallBanner
            src="/images/smallbanner1.png"
            title="تابستان را خنک بمانید."
            description="انواع کولر های آبی با تخفیف ویژه"
            buttonText="مشاهده همه"
            direction="left"
            href="/products"
          />
        </div>
        <div className="flex items-center justify-between my-4">
          <h2 className="text-2xl font-bold">محصولات پر فروش</h2>
          <Link
            href="#"
            className="flex items-center gap-2 text-sm font-semibold text-accent"
          >
            مشاهده ی همه{" "}
            <span>
              <MoveLeft />
            </span>
          </Link>
        </div>
        <HomeProductCard
          img="/images/air-cooler.webp"
          title="کولر آبی"
          price={15000000}
          tag="hot"
        />
      </main>
    </div>
  );
}
