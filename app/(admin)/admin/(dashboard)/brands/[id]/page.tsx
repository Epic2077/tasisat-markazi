import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { getDb } from "@/src/db/client";
import { brands } from "@/src/db/schema";
import { requireStaff } from "@/src/lib/admin/auth";
import { listMediaLibrary } from "@/src/repositories/admin";
import BrandForm from "@/components/admin/BrandForm";
import { AdminPageHeader, Notice } from "@/components/admin/ui";

export const metadata = { title: "ویرایش برند" };

export default async function EditBrandPage(props: PageProps<"/admin/brands/[id]">) {
  await requireStaff("brands.manage");
  const { id } = await props.params;
  const [brand] = await getDb().select().from(brands).where(eq(brands.id, id)).limit(1);
  if (!brand) notFound();
  const media = await listMediaLibrary();
  const params = await props.searchParams;

  return (
    <div>
      <AdminPageHeader title={`ویرایش «${brand.name}»`} />
      {params.saved === "1" && <Notice kind="success">برند ذخیره شد.</Notice>}
      {typeof params.error === "string" && <Notice kind="error">{params.error}</Notice>}
      <BrandForm
        brand={{ id: brand.id, name: brand.name, slug: brand.slug, logoId: brand.logoId }}
        media={media}
      />
    </div>
  );
}
