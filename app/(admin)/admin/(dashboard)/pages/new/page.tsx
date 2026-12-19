import { requireStaff } from "@/src/lib/admin/auth";
import PageForm from "@/components/admin/PageForm";
import { AdminPageHeader } from "@/components/admin/ui";

export const metadata = { title: "افزودن صفحه" };

export default async function NewPage() {
  await requireStaff("pages.manage");
  return (
    <div>
      <AdminPageHeader title="افزودن صفحه" />
      <PageForm page={null} />
    </div>
  );
}
