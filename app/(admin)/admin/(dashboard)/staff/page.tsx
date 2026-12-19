import { requireStaff } from "@/src/lib/admin/auth";
import { listRolesWithPermissions, listStaffWithRoles } from "@/src/repositories/admin";
import { AdminPageHeader, cardClass } from "@/components/admin/ui";

export const metadata = { title: "کارکنان و نقش‌ها" };

export default async function AdminStaffPage() {
  await requireStaff("staff.manage");
  const [staff, roles] = await Promise.all([
    listStaffWithRoles(),
    listRolesWithPermissions(),
  ]);

  return (
    <div>
      <AdminPageHeader
        title="کارکنان و نقش‌ها"
        description="اعضای پنل مدیریت و مجوزهای هر نقش"
      />

      <section className={`${cardClass} mb-6 overflow-x-auto p-0`}>
        <table className="w-full min-w-[620px] text-sm">
          <thead className="border-b border-border/70 bg-muted/40 text-xs text-muted-foreground">
            <tr>
              <th className="px-4 py-3 text-right font-semibold">نام</th>
              <th className="px-4 py-3 text-right font-semibold">ایمیل / موبایل</th>
              <th className="px-4 py-3 text-right font-semibold">نقش‌ها</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/60">
            {staff.map((member) => (
              <tr key={member.id}>
                <td className="px-4 py-3 font-semibold">{member.fullName ?? "—"}</td>
                <td className="px-4 py-3 text-muted-foreground" dir="ltr">
                  {member.email ?? member.phone ?? "—"}
                </td>
                <td className="px-4 py-3">
                  <div className="flex flex-wrap gap-1.5">
                    {member.roles.map((role) => (
                      <span
                        key={role.roleCode}
                        className="rounded-full bg-accent/15 px-2.5 py-0.5 text-xs font-semibold text-accent"
                      >
                        {role.roleName}
                      </span>
                    ))}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section>
        <h2 className="mb-3 text-lg font-bold">نقش‌ها و مجوزها</h2>
        <div className="grid gap-4 md:grid-cols-2">
          {roles.map((role) => (
            <div key={role.id} className={cardClass}>
              <div className="flex items-center justify-between">
                <h3 className="font-bold">{role.name}</h3>
                <span className="text-xs text-muted-foreground" dir="ltr">
                  {role.code}
                </span>
              </div>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {role.permissions.map((permission) => (
                  <span
                    key={permission}
                    className="rounded-full border border-border px-2 py-0.5 text-[11px] text-muted-foreground"
                    dir="ltr"
                  >
                    {permission}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
