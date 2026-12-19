/**
 * Seeds Phase 2 admin foundations: roles, permissions, default admin user,
 * storefront menus and homepage blocks.
 *
 * Usage: npm run db:seed-admin
 */
import { randomUUID } from "node:crypto";
import { existsSync } from "node:fs";
import { eq, sql } from "drizzle-orm";
import { closeDb, getDb } from "../src/db/client";
import {
  menuItems,
  menus,
  pageBlocks,
  permissions,
  profiles,
  rolePermissions,
  roles,
  staffRoles,
} from "../src/db/schema";
import { hashPassword } from "../src/lib/admin/password";
import { PERMISSIONS, ROLE_BLUEPRINTS } from "../src/lib/admin/permissions";

if (!process.env.DATABASE_URL && existsSync(".env.local")) {
  process.loadEnvFile(".env.local");
}

async function seedAdmin() {
  const db = getDb();

  for (const permission of PERMISSIONS) {
    await db
      .insert(permissions)
      .values(permission)
      .onConflictDoUpdate({
        target: permissions.code,
        set: { resource: permission.resource, action: permission.action },
      });
  }

  const allPermissions = await db.select().from(permissions);
  const permissionByCode = new Map(allPermissions.map((row) => [row.code, row.id]));

  for (const blueprint of ROLE_BLUEPRINTS) {
    await db
      .insert(roles)
      .values({ code: blueprint.code, name: blueprint.name })
      .onConflictDoUpdate({ target: roles.code, set: { name: blueprint.name } });
    const [role] = await db.select().from(roles).where(eq(roles.code, blueprint.code)).limit(1);
    await db.delete(rolePermissions).where(eq(rolePermissions.roleId, role.id));
    const rows = blueprint.permissions
      .map((code) => permissionByCode.get(code))
      .filter((id): id is string => Boolean(id))
      .map((permissionId) => ({ roleId: role.id, permissionId }));
    if (rows.length > 0) await db.insert(rolePermissions).values(rows);
  }

  const adminEmail = process.env.ADMIN_EMAIL ?? "admin@tasisat.local";
  const adminPassword = process.env.ADMIN_PASSWORD ?? "admin1234";
  const adminName = process.env.ADMIN_NAME ?? "مدیر سیستم";
  const [existingAdmin] = await db
    .select()
    .from(profiles)
    .where(sql`lower(${profiles.email}) = lower(${adminEmail})`)
    .limit(1);

  let adminId: string;
  if (existingAdmin) {
    adminId = existingAdmin.id;
    await db
      .update(profiles)
      .set({
        type: "staff",
        fullName: existingAdmin.fullName ?? adminName,
        passwordHash: existingAdmin.passwordHash ?? hashPassword(adminPassword),
        updatedAt: new Date(),
      })
      .where(eq(profiles.id, adminId));
  } else {
    const [inserted] = await db
      .insert(profiles)
      .values({
        id: randomUUID(),
        type: "staff",
        email: adminEmail,
        fullName: adminName,
        passwordHash: hashPassword(adminPassword),
      })
      .returning({ id: profiles.id });
    adminId = inserted.id;
  }

  const [superRole] = await db.select().from(roles).where(eq(roles.code, "super_admin")).limit(1);
  await db
    .insert(staffRoles)
    .values({ profileId: adminId, roleId: superRole.id })
    .onConflictDoNothing();

  // ---- Default menus ----
  for (const [key, name] of [
    ["header", "منوی اصلی هدر"],
    ["footer", "لینک‌های سریع فوتر"],
  ] as const) {
    await db.insert(menus).values({ key, name }).onConflictDoNothing();
  }
  const menuRows = await db.select().from(menus);
  const menuByKey = new Map(menuRows.map((row) => [row.key, row]));

  const headerMenu = menuByKey.get("header");
  if (headerMenu) {
    const existing = await db
      .select({ id: menuItems.id })
      .from(menuItems)
      .where(eq(menuItems.menuId, headerMenu.id))
      .limit(1);
    if (existing.length === 0) {
      await db.insert(menuItems).values(
        [
          ["صفحه اصلی", "/"],
          ["محصولات", "#categories"],
          ["پیشنهاد ویژه", "/offers"],
          ["مجله و راهنما", "/blog"],
          ["درباره ما", "/about"],
          ["تماس با ما", "/contact"],
        ].map(([label, href], index) => ({
          menuId: headerMenu.id,
          label,
          href,
          sortOrder: index,
          isActive: true,
        })),
      );
    }
  }

  const footerMenu = menuByKey.get("footer");
  if (footerMenu) {
    const existing = await db
      .select({ id: menuItems.id })
      .from(menuItems)
      .where(eq(menuItems.menuId, footerMenu.id))
      .limit(1);
    if (existing.length === 0) {
      await db.insert(menuItems).values(
        [
          ["صفحه اصلی", "/"],
          ["همه محصولات", "/products"],
          ["پیشنهاد ویژه", "/offers"],
          ["مجله و راهنما", "/blog"],
          ["درباره ما", "/about"],
          ["تماس با ما", "/contact"],
        ].map(([label, href], index) => ({
          menuId: footerMenu.id,
          label,
          href,
          sortOrder: index,
          isActive: true,
        })),
      );
    }
  }

  // ---- Default homepage blocks ----
  const existingBlocks = await db.select({ id: pageBlocks.id }).from(pageBlocks).limit(1);
  if (existingBlocks.length === 0) {
    await db.insert(pageBlocks).values([
      { placement: "homepage", type: "hero", props: {}, sortOrder: 0, isActive: true },
      { placement: "homepage", type: "categories", props: { limit: 6 }, sortOrder: 1, isActive: true },
      {
        placement: "homepage",
        type: "promo",
        title: "گرمای مطبوع در خانه",
        props: {
          src: "/images/smallbanner2.png",
          title: "گرمای مطبوع در خانه",
          description: "انواع بخاری های برقی و گازی",
          buttonText: "مشاهده همه",
          href: "/categories/بخاری",
          direction: "right",
        },
        sortOrder: 2,
        isActive: true,
      },
      {
        placement: "homepage",
        type: "promo",
        title: "تابستان را خنک بمانید.",
        props: {
          src: "/images/smallbanner1.png",
          title: "تابستان را خنک بمانید.",
          description: "انواع کولر های آبی با تخفیف ویژه",
          buttonText: "مشاهده همه",
          href: "/categories/water-cooler",
          direction: "left",
        },
        sortOrder: 3,
        isActive: true,
      },
      {
        placement: "homepage",
        type: "product_section",
        title: "پیشنهادهای ویژه",
        props: { source: "offers" },
        sortOrder: 4,
        isActive: true,
      },
      {
        placement: "homepage",
        type: "product_section",
        title: "جدیدترین محصولات",
        props: { source: "newest", href: "/products" },
        sortOrder: 5,
        isActive: true,
      },
    ]);
  }

  console.log(`Admin seed complete. Login: ${adminEmail} / ${adminPassword}`);
}

seedAdmin()
  .catch((error) => {
    console.error("Admin seed failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await closeDb();
  });
