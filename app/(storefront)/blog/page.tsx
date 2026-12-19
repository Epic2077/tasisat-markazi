import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { CalendarDays } from "lucide-react";
import { getBlogIndexData } from "@/src/services/content";
import { buildMetadata } from "@/src/lib/seo";
import { siteConfig } from "@/src/lib/site";
import type { AppRoute } from "@/src/lib/routes";

export const metadata: Metadata = buildMetadata({
  title: `مجله و راهنما | ${siteConfig.name}`,
  description: "مقالات آموزشی، راهنمای خرید و نگهداری تاسیسات گرمایشی و سرمایشی.",
  path: "/blog",
});

function formatDate(value: Date | null): string {
  if (!value) return "";
  try {
    return new Intl.DateTimeFormat("fa-IR", { year: "numeric", month: "long", day: "numeric" }).format(value);
  } catch {
    return "";
  }
}

export default function BlogPage(props: PageProps<"/blog">) {
  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-8 md:px-8">
      <div className="mb-8">
        <h1 className="text-2xl font-black sm:text-3xl">مجله و راهنما</h1>
        <p className="mt-2 text-muted-foreground">
          مقالات آموزشی، راهنمای خرید و نکات نگهداری تاسیسات گرمایشی و سرمایشی
        </p>
      </div>
      <Suspense fallback={<p className="text-muted-foreground">در حال بارگذاری…</p>}>
        <BlogList searchParams={props.searchParams} />
      </Suspense>
    </main>
  );
}

async function BlogList({ searchParams }: Pick<PageProps<"/blog">, "searchParams">) {
  const params = await searchParams;
  const category = typeof params.category === "string" ? params.category : null;
  const { posts, categories } = await getBlogIndexData(category);

  return (
    <>
      {categories.length > 0 && (
        <div className="mb-6 flex flex-wrap gap-2">
          <Link
            href="/blog"
            className={`rounded-full border px-4 py-1.5 text-sm transition-colors ${
              !category
                ? "border-accent bg-accent/15 font-semibold text-foreground"
                : "border-border text-muted-foreground hover:border-accent hover:text-accent"
            }`}
          >
            همه
          </Link>
          {categories.map((item) => (
            <Link
              key={item.id}
              href={`/blog?category=${item.slug}` as AppRoute}
              className={`rounded-full border px-4 py-1.5 text-sm transition-colors ${
                category === item.slug
                  ? "border-accent bg-accent/15 font-semibold text-foreground"
                  : "border-border text-muted-foreground hover:border-accent hover:text-accent"
              }`}
            >
              {item.name}
            </Link>
          ))}
        </div>
      )}

      {posts.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-border p-12 text-center text-muted-foreground">
          هنوز مقاله‌ای منتشر نشده است.
        </div>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {posts.map((post) => (
            <article
              key={post.id}
              className="group flex flex-col overflow-hidden rounded-2xl border border-border/70 bg-card transition hover:shadow-lg"
            >
              <Link href={`/blog/${post.slug}` as AppRoute} className="flex flex-1 flex-col">
                <div className="relative aspect-[16/9] overflow-hidden bg-muted">
                  {post.coverMediaKey ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={post.coverMediaKey}
                      alt={post.title}
                      className="size-full object-cover transition duration-300 group-hover:scale-105"
                    />
                  ) : (
                    <div className="flex size-full items-center justify-center bg-gradient-to-br from-accent/20 to-primary/10 text-sm text-muted-foreground">
                      مجله تاسیسات مرکزی
                    </div>
                  )}
                </div>
                <div className="flex flex-1 flex-col p-4">
                  {post.categoryName && (
                    <span className="mb-2 w-fit rounded-full bg-accent/15 px-2.5 py-0.5 text-xs font-semibold text-accent">
                      {post.categoryName}
                    </span>
                  )}
                  <h2 className="line-clamp-2 text-base font-bold leading-7 group-hover:text-accent">
                    {post.title}
                  </h2>
                  {post.excerpt && (
                    <p className="mt-2 line-clamp-3 text-sm leading-6 text-muted-foreground">
                      {post.excerpt}
                    </p>
                  )}
                  <span className="mt-auto flex items-center gap-1.5 pt-4 text-xs text-muted-foreground">
                    <CalendarDays className="size-3.5" />
                    {formatDate(post.publishAt ?? post.createdAt)}
                  </span>
                </div>
              </Link>
            </article>
          ))}
        </div>
      )}
    </>
  );
}
