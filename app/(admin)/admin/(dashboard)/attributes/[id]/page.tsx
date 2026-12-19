import { notFound } from "next/navigation";
import { requireStaff } from "@/src/lib/admin/auth";
import { listAttributesWithOptions } from "@/src/repositories/admin";
import AttributeForm from "@/components/admin/AttributeForm";
import { AdminPageHeader, Notice } from "@/components/admin/ui";

export const metadata = { title: "ویرایش ویژگی" };

export default async function EditAttributePage(props: PageProps<"/admin/attributes/[id]">) {
  await requireStaff("attributes.manage");
  const { id } = await props.params;
  const attributes = await listAttributesWithOptions();
  const attribute = attributes.find((item) => item.id === id);
  if (!attribute) notFound();
  const params = await props.searchParams;

  return (
    <div>
      <AdminPageHeader title={`ویرایش «${attribute.name}»`} />
      {params.saved === "1" && <Notice kind="success">ویژگی ذخیره شد.</Notice>}
      {typeof params.error === "string" && <Notice kind="error">{params.error}</Notice>}
      <AttributeForm attribute={attribute} />
    </div>
  );
}
