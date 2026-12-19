import "server-only";
import { redirect } from "next/navigation";
import { findStaffById, type StaffRow } from "@/src/repositories/admin-auth";
import { readStaffSession } from "./session";
import type { PermissionCode } from "./permissions";

export type StaffUser = {
  id: string;
  fullName: string;
  email: string | null;
  phone: string | null;
  roles: string[];
  permissions: string[];
};

export function toStaffUser(row: StaffRow): StaffUser {
  return {
    id: row.id,
    fullName: row.fullName ?? row.email ?? row.phone ?? "کاربر",
    email: row.email,
    phone: row.phone,
    roles: row.roles,
    permissions: row.permissions,
  };
}

export async function getCurrentStaff(): Promise<StaffUser | null> {
  const profileId = await readStaffSession();
  if (!profileId) return null;
  const row = await findStaffById(profileId);
  return row ? toStaffUser(row) : null;
}

export function staffHasPermission(staff: StaffUser, permission: PermissionCode): boolean {
  return staff.permissions.includes(permission);
}

export async function requireStaff(permission?: PermissionCode): Promise<StaffUser> {
  const staff = await getCurrentStaff();
  if (!staff) redirect("/admin/login");
  if (permission && !staffHasPermission(staff, permission)) {
    redirect("/admin?denied=1");
  }
  return staff;
}

export async function requireActionStaff(permission?: PermissionCode): Promise<StaffUser> {
  const staff = await getCurrentStaff();
  if (!staff || (permission && !staffHasPermission(staff, permission))) {
    throw new Error("دسترسی غیرمجاز");
  }
  return staff;
}
