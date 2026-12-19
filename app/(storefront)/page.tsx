import type { Metadata } from "next";
import HomeBlocks from "@/components/home/HomeBlocks";
import { getHomeData } from "@/src/services/catalog";
import { getHomepageBlocks } from "@/src/services/content";
import { buildMetadata } from "@/src/lib/seo";
import { siteConfig } from "@/src/lib/site";

export const metadata: Metadata = buildMetadata({
  title: siteConfig.title,
  description: siteConfig.description,
  path: "/",
});

export default async function Home() {
  const [blocks, home] = await Promise.all([getHomepageBlocks(), getHomeData()]);

  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-4 md:px-8">
      <HomeBlocks blocks={blocks} data={home} />
    </main>
  );
}
