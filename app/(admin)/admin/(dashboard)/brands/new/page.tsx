import { requireStaff } from "@/src/lib/admin/auth";
import { listMediaLibrary } from "@/src/repositories/admin";
import BrandForm from "@/components/admin/BrandForm";
import { AdminPageHeader } from "@/components/admin/ui";

export const metadata = { title: "افزودن برند" };

export default async function NewBrandPage() {
  await requireStaff("brands.manage");
  const media = await listMediaLibrary();
  return (
    <div>
      <AdminPageHeader title="افزودن برند" />
      <BrandForm brand={null} media={media} />
    </div>
  );
}
