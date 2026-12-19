import { requireStaff } from "@/src/lib/admin/auth";
import AttributeForm from "@/components/admin/AttributeForm";
import { AdminPageHeader } from "@/components/admin/ui";

export const metadata = { title: "افزودن ویژگی" };

export default async function NewAttributePage() {
  await requireStaff("attributes.manage");
  return (
    <div>
      <AdminPageHeader title="افزودن ویژگی" />
      <AttributeForm attribute={null} />
    </div>
  );
}
