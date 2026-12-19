import { requireStaff } from "@/src/lib/admin/auth";
import AdminSidebar from "@/components/admin/AdminSidebar";

export const instant = false;

export default async function AdminDashboardLayout({
  children,
}: LayoutProps<"/admin">) {
  const staff = await requireStaff();

  return (
    <div dir="rtl" className="min-h-screen bg-background lg:flex">
      <AdminSidebar staff={staff} />
      <main className="min-w-0 flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
    </div>
  );
}
