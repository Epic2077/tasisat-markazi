import { Flame, Snowflake } from "lucide-react";
import Banner, { type BannerSlide } from "./banner";
import Categories from "./Categories";
import SmallBanner from "../shared/SmallBanner";
import ProductSection from "../Products/ProductSection";
import type { HomeData } from "@/src/services/catalog";
import type { HomepageBlock } from "@/src/services/content";
import type { AppRoute } from "@/src/lib/routes";
import HomeTrust from "./Trust";

function toRoute(value: unknown, fallback: AppRoute): AppRoute {
  return typeof value === "string" && value.startsWith("/")
    ? (value as AppRoute)
    : fallback;
}

function PromoGrid({ blocks }: { blocks: HomepageBlock[] }) {
  return (
    <div className="grid gap-4 md:grid-cols-2">
      {blocks.map((block) => {
        const href = toRoute(block.props.href, "/products");
        const title =
          typeof block.props.title === "string"
            ? block.props.title
            : (block.title ?? "");
        const description =
          typeof block.props.description === "string"
            ? block.props.description
            : undefined;
        const src =
          typeof block.props.src === "string"
            ? block.props.src
            : "/images/smallbanner2.png";
        const direction = block.props.direction === "left" ? "left" : "right";
        const buttonText =
          typeof block.props.buttonText === "string"
            ? block.props.buttonText
            : "مشاهده همه";
        const icon =
          href.includes("بخاری") || href.includes("heaters") ? (
            <Flame />
          ) : href.includes("water-cooler") || href.includes("cool") ? (
            <Snowflake />
          ) : undefined;
        return (
          <SmallBanner
            key={block.id}
            title={title}
            description={description}
            src={src}
            direction={direction}
            href={href}
            buttonText={buttonText}
            icon={icon}
          />
        );
      })}
    </div>
  );
}

export default function HomeBlocks({
  blocks,
  data,
}: {
  blocks: HomepageBlock[];
  data: HomeData;
}) {
  const items: React.ReactNode[] = [];
  let index = 0;
  while (index < blocks.length) {
    const block = blocks[index];
    if (block.type === "promo") {
      const group: HomepageBlock[] = [];
      while (index < blocks.length && blocks[index].type === "promo") {
        group.push(blocks[index]);
        index += 1;
      }
      items.push(<PromoGrid key={`promos-${group[0].id}`} blocks={group} />);
      continue;
    }

    if (block.type === "hero") {
      const slides = Array.isArray(block.props.slides)
        ? (block.props.slides as unknown as BannerSlide[])
        : undefined;
      items.push(<Banner key={block.id} slides={slides} />);
    } else if (block.type === "categories") {
      const limit = Number(block.props.limit);
      const list =
        Number.isFinite(limit) && limit > 0
          ? data.categories.slice(0, limit)
          : data.categories;
      items.push(<Categories key={block.id} categories={list} />);
    } else if (block.type === "product_section") {
      const source = block.props.source === "offers" ? "offers" : "newest";
      const products = source === "offers" ? data.offers : data.newest;
      const limit = Number(block.props.limit);
      const list =
        Number.isFinite(limit) && limit > 0
          ? products.slice(0, limit)
          : products;
      items.push(
        <ProductSection
          key={block.id}
          title={
            typeof block.props.title === "string"
              ? block.props.title
              : (block.title ?? "")
          }
          href={
            block.props.href
              ? toRoute(block.props.href, "/products")
              : undefined
          }
          products={list}
        />,
      );
    } else if (block.type === "trust") {
      items.push(<HomeTrust key={block.id} />);
    } else if (block.type === "custom_text") {
      items.push(
        <section
          key={block.id}
          className="my-8 rounded-3xl border border-border/70 bg-card p-6"
        >
          <h2 className="mb-2 text-xl font-bold">
            {typeof block.props.title === "string"
              ? block.props.title
              : (block.title ?? "")}
          </h2>
          {typeof block.props.body === "string" && (
            <p className="leading-8 text-muted-foreground">
              {block.props.body}
            </p>
          )}
        </section>,
      );
    }

    index += 1;
  }

  return <>{items}</>;
}
