import { requireStaff } from "@/src/lib/admin/auth";
import { listAdminBlogCategories, listMediaLibrary } from "@/src/repositories/admin";
import BlogPostForm from "@/components/admin/BlogPostForm";
import { AdminPageHeader } from "@/components/admin/ui";

export const metadata = { title: "افزودن مقاله" };

export default async function NewBlogPostPage() {
  await requireStaff("blog.manage");
  const [categories, media] = await Promise.all([
    listAdminBlogCategories(),
    listMediaLibrary(),
  ]);
  return (
    <div>
      <AdminPageHeader title="افزودن مقاله" />
      <BlogPostForm post={null} categories={categories} media={media} />
    </div>
  );
}
