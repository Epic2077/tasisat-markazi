export const PERMISSIONS = [
  { code: "dashboard.view", resource: "dashboard", action: "view" },
  { code: "products.view", resource: "products", action: "view" },
  { code: "products.manage", resource: "products", action: "manage" },
  { code: "categories.manage", resource: "categories", action: "manage" },
  { code: "brands.manage", resource: "brands", action: "manage" },
  { code: "attributes.manage", resource: "attributes", action: "manage" },
  { code: "inventory.view", resource: "inventory", action: "view" },
  { code: "inventory.manage", resource: "inventory", action: "manage" },
  { code: "media.manage", resource: "media", action: "manage" },
  { code: "pages.manage", resource: "pages", action: "manage" },
  { code: "homepage.manage", resource: "homepage", action: "manage" },
  { code: "menus.manage", resource: "menus", action: "manage" },
  { code: "blog.manage", resource: "blog", action: "manage" },
  { code: "redirects.manage", resource: "redirects", action: "manage" },
  { code: "staff.manage", resource: "staff", action: "manage" },
  { code: "audit.view", resource: "audit", action: "view" },
] as const;

export type PermissionCode = (typeof PERMISSIONS)[number]["code"];

export const ALL_PERMISSION_CODES = PERMISSIONS.map((permission) => permission.code);

export const ROLE_BLUEPRINTS: {
  code: string;
  name: string;
  permissions: PermissionCode[];
}[] = [
  {
    code: "super_admin",
    name: "مدیر کل",
    permissions: [...ALL_PERMISSION_CODES],
  },
  {
    code: "catalog_manager",
    name: "مدیر کاتالوگ",
    permissions: [
      "dashboard.view",
      "products.view",
      "products.manage",
      "categories.manage",
      "brands.manage",
      "attributes.manage",
      "inventory.view",
      "inventory.manage",
      "media.manage",
      "audit.view",
    ],
  },
  {
    code: "content_editor",
    name: "سردبیر محتوا",
    permissions: [
      "dashboard.view",
      "pages.manage",
      "homepage.manage",
      "menus.manage",
      "blog.manage",
      "media.manage",
    ],
  },
  {
    code: "inventory_manager",
    name: "مدیر انبار",
    permissions: [
      "dashboard.view",
      "products.view",
      "inventory.view",
      "inventory.manage",
      "audit.view",
    ],
  },
  {
    code: "seo_manager",
    name: "مدیر سئو",
    permissions: ["dashboard.view", "redirects.manage", "audit.view"],
  },
  {
    code: "analyst",
    name: "تحلیل‌گر",
    permissions: ["dashboard.view", "audit.view"],
  },
];
