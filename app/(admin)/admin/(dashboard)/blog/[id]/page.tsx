import Link from "next/link";
import { notFound } from "next/navigation";
import { requireStaff } from "@/src/lib/admin/auth";
import {
  getAdminPostById,
  getSeoMetaForEntity,
  listAdminBlogCategories,
  listMediaLibrary,
} from "@/src/repositories/admin";
import { deleteBlogPostAction } from "@/app/(admin)/admin/actions";
import BlogPostForm from "@/components/admin/BlogPostForm";
import { AdminPageHeader, btnDanger, btnSecondary, Notice } from "@/components/admin/ui";

export const metadata = { title: "ویرایش مقاله" };

export default async function EditBlogPostPage(props: PageProps<"/admin/blog/[id]">) {
  await requireStaff("blog.manage");
  const { id } = await props.params;
  const [data, categories, media, seo] = await Promise.all([
    getAdminPostById(id),
    listAdminBlogCategories(),
    listMediaLibrary(),
    getSeoMetaForEntity("post", id),
  ]);
  if (!data) notFound();
  const params = await props.searchParams;

  return (
    <div>
      <AdminPageHeader
        title={`ویرایش «${data.post.title}»`}
        actions={
          data.post.status === "published" ? (
            <Link href={`/blog/${data.post.slug}`} target="_blank" className={btnSecondary}>
              مشاهده مقاله
            </Link>
          ) : null
        }
      />
      {params.saved === "1" && <Notice kind="success">مقاله ذخیره شد.</Notice>}
      {typeof params.error === "string" && <Notice kind="error">{params.error}</Notice>}
      <BlogPostForm
        post={{
          id: data.post.id,
          title: data.post.title,
          slug: data.post.slug,
          excerpt: data.post.excerpt,
          body: data.post.body,
          coverMediaId: data.post.coverMediaId,
          categoryId: data.post.categoryId,
          status: data.post.status,
          publishAt: data.post.publishAt,
          tags: data.tags.map((tag) => tag.name),
          seo: seo
            ? { title: seo.title, description: seo.description, canonical: seo.canonical, robots: seo.robots }
            : null,
        }}
        categories={categories}
        media={media}
      />
      <form action={deleteBlogPostAction} className="mt-6 border-t border-border/70 pt-5">
        <input type="hidden" name="id" value={data.post.id} />
        <button type="submit" className={btnDanger}>
          حذف مقاله
        </button>
      </form>
    </div>
  );
}
