import Link from "next/link";
import { notFound } from "next/navigation";
import { requireStaff } from "@/src/lib/admin/auth";
import { getAdminPageById, getSeoMetaForEntity } from "@/src/repositories/admin";
import { deletePageAction } from "@/app/(admin)/admin/actions";
import PageForm from "@/components/admin/PageForm";
import { AdminPageHeader, btnDanger, btnSecondary, Notice } from "@/components/admin/ui";

export const metadata = { title: "ویرایش صفحه" };

export default async function EditPage(props: PageProps<"/admin/pages/[id]">) {
  await requireStaff("pages.manage");
  const { id } = await props.params;
  const [page, seo] = await Promise.all([getAdminPageById(id), getSeoMetaForEntity("page", id)]);
  if (!page) notFound();
  const params = await props.searchParams;

  return (
    <div>
      <AdminPageHeader
        title={`ویرایش «${page.title}»`}
        actions={
          page.status === "published" ? (
            <Link href={`/pages/${page.slug}`} target="_blank" className={btnSecondary}>
              مشاهده صفحه
            </Link>
          ) : null
        }
      />
      {params.saved === "1" && <Notice kind="success">صفحه ذخیره شد.</Notice>}
      {typeof params.error === "string" && <Notice kind="error">{params.error}</Notice>}
      <PageForm
        page={{
          id: page.id,
          title: page.title,
          slug: page.slug,
          body: page.body,
          type: page.type,
          status: page.status,
          publishAt: page.publishAt,
          seo: seo
            ? { title: seo.title, description: seo.description, canonical: seo.canonical, robots: seo.robots }
            : null,
        }}
      />
      <form action={deletePageAction} className="mt-6 border-t border-border/70 pt-5">
        <input type="hidden" name="id" value={page.id} />
        <button type="submit" className={btnDanger}>
          حذف صفحه
        </button>
      </form>
    </div>
  );
}
