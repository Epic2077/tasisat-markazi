import "server-only";
import { and, eq, sql } from "drizzle-orm";
import { getDb } from "@/src/db/client";
import {
  permissions,
  profiles,
  rolePermissions,
  roles,
  staffRoles,
} from "@/src/db/schema";

export type StaffRow = {
  id: string;
  fullName: string | null;
  email: string | null;
  phone: string | null;
  passwordHash: string | null;
  roles: string[];
  permissions: string[];
};

async function loadRolesAndPermissions(profileId: string): Promise<{
  roles: string[];
  permissions: string[];
}> {
  const db = getDb();
  const roleRows = await db
    .select({ code: roles.code })
    .from(staffRoles)
    .innerJoin(roles, eq(staffRoles.roleId, roles.id))
    .where(eq(staffRoles.profileId, profileId));

  const permissionRows = await db
    .select({ code: permissions.code })
    .from(staffRoles)
    .innerJoin(rolePermissions, eq(staffRoles.roleId, rolePermissions.roleId))
    .innerJoin(permissions, eq(rolePermissions.permissionId, permissions.id))
    .where(eq(staffRoles.profileId, profileId));

  return {
    roles: roleRows.map((row) => row.code),
    permissions: [...new Set(permissionRows.map((row) => row.code))],
  };
}

export async function findStaffAuthByEmail(email: string): Promise<StaffRow | null> {
  const [profile] = await getDb()
    .select({
      id: profiles.id,
      fullName: profiles.fullName,
      email: profiles.email,
      phone: profiles.phone,
      passwordHash: profiles.passwordHash,
    })
    .from(profiles)
    .where(
      and(
        eq(profiles.type, "staff"),
        sql`lower(${profiles.email}) = lower(${email})`,
      ),
    )
    .limit(1);
  if (!profile) return null;
  const access = await loadRolesAndPermissions(profile.id);
  return { ...profile, ...access };
}

export async function findStaffById(profileId: string): Promise<StaffRow | null> {
  const [profile] = await getDb()
    .select({
      id: profiles.id,
      fullName: profiles.fullName,
      email: profiles.email,
      phone: profiles.phone,
      passwordHash: profiles.passwordHash,
    })
    .from(profiles)
    .where(and(eq(profiles.id, profileId), eq(profiles.type, "staff")))
    .limit(1);
  if (!profile) return null;
  const access = await loadRolesAndPermissions(profile.id);
  return { ...profile, ...access };
}
