import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CalendarDays, UserRound } from "lucide-react";
import Breadcrumbs from "@/components/shared/Breadcrumbs";
import { getPublishedBlogPost } from "@/src/services/content";
import { buildMetadata } from "@/src/lib/seo";
import { decodeRouteParam } from "@/src/lib/routes";
import { siteConfig } from "@/src/lib/site";

export async function generateMetadata({
  params,
}: PageProps<"/blog/[slug]">): Promise<Metadata> {
  const slug = decodeRouteParam((await params).slug);
  const post = await getPublishedBlogPost(slug);
  if (!post) {
    return { title: { absolute: `مقاله یافت نشد | ${siteConfig.name}` } };
  }
  return buildMetadata({
    title: `${post.post.title} | ${siteConfig.name}`,
    description: post.post.excerpt ?? `${post.post.title} — ${siteConfig.name}`,
    path: `/blog/${post.post.slug}`,
    seo: post.seo,
    image: post.coverMediaKey ? { url: post.coverMediaKey, alt: post.post.title } : undefined,
  });
}

function formatDate(value: Date | null): string {
  if (!value) return "";
  try {
    return new Intl.DateTimeFormat("fa-IR", { year: "numeric", month: "long", day: "numeric" }).format(value);
  } catch {
    return "";
  }
}

export default async function BlogPostPage(props: PageProps<"/blog/[slug]">) {
  const slug = decodeRouteParam((await props.params).slug);
  const post = await getPublishedBlogPost(slug);
  if (!post) notFound();

  const paragraphs = (post.post.body ?? "")
    .split(/\n+/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean);

  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-8 md:px-8">
      <Breadcrumbs
        items={[
          { name: "خانه", href: "/" },
          { name: "مجله و راهنما", href: "/blog" },
          { name: post.post.title, href: `/blog/${post.post.slug}` },
        ]}
      />

      <article className="mt-6">
        <header className="mb-6">
          <div className="mb-3 flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
            {post.categoryName && (
              <Link
                href={`/blog?category=${post.categorySlug}`}
                className="rounded-full bg-accent/15 px-3 py-1 font-semibold text-accent"
              >
                {post.categoryName}
              </Link>
            )}
            <span className="flex items-center gap-1">
              <CalendarDays className="size-3.5" />
              {formatDate(post.post.publishAt ?? post.post.createdAt)}
            </span>
            {post.authorName && (
              <span className="flex items-center gap-1">
                <UserRound className="size-3.5" />
                {post.authorName}
              </span>
            )}
          </div>
          <h1 className="text-2xl font-black leading-relaxed sm:text-3xl">{post.post.title}</h1>
          {post.post.excerpt && (
            <p className="mt-3 leading-8 text-muted-foreground">{post.post.excerpt}</p>
          )}
        </header>

        {post.coverMediaKey && (
          <div className="mb-6 overflow-hidden rounded-3xl border border-border/70">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={post.coverMediaKey} alt={post.post.title} className="w-full object-cover" />
          </div>
        )}

        <div className="space-y-4 leading-8 text-foreground/90">
          {paragraphs.length > 0 ? (
            paragraphs.map((paragraph, index) => <p key={index}>{paragraph}</p>)
          ) : (
            <p className="text-muted-foreground">محتوای این مقاله به‌زودی تکمیل می‌شود.</p>
          )}
        </div>

        {post.tags.length > 0 && (
          <div className="mt-8 flex flex-wrap gap-2 border-t border-border/60 pt-4">
            {post.tags.map((tag) => (
              <span
                key={tag.id}
                className="rounded-full border border-border px-3 py-1 text-xs text-muted-foreground"
              >
                #{tag.name}
              </span>
            ))}
          </div>
        )}
      </article>
    </main>
  );
}
