import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Breadcrumbs from "@/components/shared/Breadcrumbs";
import { getPublishedPageBySlug } from "@/src/services/content";
import { buildMetadata } from "@/src/lib/seo";
import { decodeRouteParam } from "@/src/lib/routes";
import { siteConfig } from "@/src/lib/site";

export async function generateMetadata({
  params,
}: PageProps<"/pages/[slug]">): Promise<Metadata> {
  const slug = decodeRouteParam((await params).slug);
  const page = await getPublishedPageBySlug(slug);
  if (!page) {
    return { title: { absolute: `صفحه یافت نشد | ${siteConfig.name}` } };
  }
  return buildMetadata({
    title: page.seo?.title ?? `${page.title} | ${siteConfig.name}`,
    description: page.seo?.description ?? `${page.title} — ${siteConfig.name}`,
    path: `/pages/${page.slug}`,
    seo: page.seo,
  });
}

export default async function ContentPage(props: PageProps<"/pages/[slug]">) {
  const slug = decodeRouteParam((await props.params).slug);
  const page = await getPublishedPageBySlug(slug);
  if (!page) notFound();

  const paragraphs = (page.body ?? "")
    .split(/\n+/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean);

  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-8 md:px-8">
      <Breadcrumbs
        items={[
          { name: "خانه", href: "/" },
          { name: page.title, href: `/pages/${page.slug}` },
        ]}
      />
      <article className="mt-6 rounded-3xl border border-border/70 bg-card p-6 sm:p-8">
        <h1 className="mb-5 text-2xl font-black sm:text-3xl">{page.title}</h1>
        <div className="space-y-4 leading-8 text-foreground/90">
          {paragraphs.length > 0 ? (
            paragraphs.map((paragraph, index) => <p key={index}>{paragraph}</p>)
          ) : (
            <p className="text-muted-foreground">محتوای این صفحه به‌زودی تکمیل می‌شود.</p>
          )}
        </div>
      </article>
    </main>
  );
}
