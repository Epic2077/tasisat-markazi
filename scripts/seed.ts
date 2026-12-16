/**
 * Catalog seed for Tasisat Markazi (Phase 1).
 *
 * Usage: npm run db:seed
 * Idempotent: truncates catalog tables and re-inserts the seed dataset.
 * Refuses to run in production unless SEED_FORCE=1.
 */
import { existsSync, statSync } from "node:fs";
import path from "node:path";
import { sql } from "drizzle-orm";
import { closeDb, getDb } from "../src/db/client";
import {
  attributeOptions,
  attributes,
  brands,
  categories,
  categoryAttributes,
  inventory,
  inventoryMovements,
  mediaAssets,
  productAttributeValues,
  productCategories,
  productFaqs,
  productImages,
  productRelations,
  productVariants,
  products,
  seoMeta,
} from "../src/db/schema";
import { normalizePersian } from "../src/lib/persian";

if (!process.env.DATABASE_URL && existsSync(".env.local")) {
  process.loadEnvFile(".env.local");
}

if (process.env.NODE_ENV === "production" && process.env.SEED_FORCE !== "1") {
  throw new Error("Refusing to seed production. Set SEED_FORCE=1 to override.");
}

type AttrSeed = {
  code: string;
  name: string;
  type: "select" | "number" | "text";
  unit?: string;
  options?: string[];
};

const ATTRIBUTES: AttrSeed[] = [
  { code: "heating_tech", name: "نوع گرمایش", type: "select", options: ["گازی", "برقی", "هیبریدی"] },
  { code: "heating_power", name: "توان گرمایشی", type: "number", unit: "وات" },
  { code: "room_coverage", name: "پوشش‌دهی", type: "number", unit: "متر مربع" },
  { code: "energy_class", name: "رده انرژی", type: "select", options: ["A", "A+", "A++", "B"] },
  { code: "cooling_capacity", name: "ظرفیت سرمایشی", type: "number", unit: "BTU" },
  { code: "airflow", name: "شدت جریان هوا", type: "number", unit: "مترمکعب بر ساعت" },
  { code: "water_tank", name: "ظرفیت مخزن آب", type: "number", unit: "لیتر" },
  { code: "panel_type", name: "نوع نصب", type: "select", options: ["دیواری", "زمینی", "کانالی"] },
  { code: "heating_capacity_kw", name: "توان حرارتی", type: "number", unit: "کیلووات" },
  { code: "radiator_type", name: "نوع رادیاتور", type: "select", options: ["پنلی", "آلومینیومی", "فولادی"] },
  { code: "towel_type", name: "نوع حوله خشک‌کن", type: "select", options: ["برقی", "آبی"] },
  { code: "power_consumption", name: "توان مصرفی", type: "number", unit: "وات" },
  { code: "warranty", name: "گارانتی", type: "select", options: ["۱۲ ماه", "۲۴ ماه", "۳۶ ماه"] },
];

type CategorySeed = {
  slug: string;
  name: string;
  description: string;
  imageKey: string;
  sortOrder: number;
  parent?: string; // parent category slug for subcategories
  filterable: string[]; // attribute codes exposed as filters
  specs: string[]; // attribute codes shown as specs on products
};

const CATEGORIES: CategorySeed[] = [
  {
    slug: "heaters",
    name: "بخاری ها",
    description:
      "بخاری گازی و برقی برای گرمایش مطبوع خانه در فصل سرد سال؛ از بخاری‌های دودکشی پرقدرت برای فضاهای بزرگ تا بخاری‌های پنلی کم‌مصرف برای اتاق‌های کوچک.",
    imageKey: "/images/heater.png",
    sortOrder: 1,
    filterable: ["heating_tech", "energy_class", "warranty"],
    specs: ["heating_tech", "heating_power", "room_coverage", "energy_class", "warranty"],
  },
  {
    slug: "air-coolers",
    name: "کولر آبی",
    description:
      "کولرهای آبی سلولزی و کم‌مصرف با بازدهی بالا و مصرف برق پایین؛ گزینه‌ای اقتصادی و مطمئن برای خنک‌سازی خانه در تابستان.",
    imageKey: "/images/air-cooler.webp",
    sortOrder: 2,
    filterable: ["energy_class", "warranty"],
    specs: ["airflow", "water_tank", "energy_class", "warranty"],
  },
  {
    slug: "split-ac",
    name: "اسپیلت",
    description:
      "اسپیلت‌های دیواری اینورتر با رده انرژی A++ و عملکرد کم‌صدا؛ سرمایش و گرمایش سریع برای اتاق‌ها و سالن‌ها.",
    imageKey: "/images/split.png",
    sortOrder: 3,
    filterable: ["panel_type", "energy_class", "warranty"],
    specs: ["cooling_capacity", "panel_type", "energy_class", "warranty"],
  },
  {
    slug: "boilers",
    name: "پکیج",
    description:
      "پکیج‌های شوفاژ دیواری با راندمان بالا برای تأمین هم‌زمان آب گرم مصرفی و گرمایش ساختمان.",
    imageKey: "/images/boiler.png",
    sortOrder: 4,
    filterable: ["panel_type", "energy_class", "warranty"],
    specs: ["heating_capacity_kw", "panel_type", "energy_class", "warranty"],
  },
  {
    slug: "radiators",
    name: "رادیاتور",
    description:
      "رادیاتورهای پنلی و آلومینیومی با تبادل حرارتی بالا و نصب آسان؛ مناسب برای سیستم‌های شوفاژ مرکزی.",
    imageKey: "/images/radiator.png",
    sortOrder: 5,
    filterable: ["radiator_type", "warranty"],
    specs: ["radiator_type", "heating_power", "warranty"],
  },
  {
    slug: "towel-warmers",
    name: "حوله خشک کن",
    description:
      "حوله خشک‌کن‌های برقی و آبی برای گرمای مطبوع سرویس بهداشتی و خشک‌کردن سریع حوله و لباس.",
    imageKey: "/images/towel-radiator.png",
    sortOrder: 6,
    filterable: ["towel_type", "warranty"],
    specs: ["towel_type", "power_consumption", "warranty"],
  },

  // ---------- Subcategories ----------
  {
    slug: "gas-heaters",
    name: "بخاری گازی",
    description: "بخاری‌های دودکشی با توان گرمایش بالا برای فضاهای بزرگ.",
    imageKey: "/images/heater.png",
    sortOrder: 1,
    parent: "heaters",
    filterable: ["energy_class", "warranty"],
    specs: ["heating_tech", "heating_power", "room_coverage", "energy_class", "warranty"],
  },
  {
    slug: "electric-heaters",
    name: "بخاری برقی و پنلی",
    description: "بخاری‌های برقی و پنلی کم‌مصرف، بی‌صدا و بدون نیاز به دودکش.",
    imageKey: "/images/heater.png",
    sortOrder: 2,
    parent: "heaters",
    filterable: ["energy_class", "warranty"],
    specs: ["heating_tech", "heating_power", "room_coverage", "energy_class", "warranty"],
  },
  {
    slug: "cellulose-coolers",
    name: "کولر آبی سلولزی",
    description: "کولرهای آبی با پوشال سلولزی و راندمان سرمایش بالا.",
    imageKey: "/images/air-cooler.webp",
    sortOrder: 1,
    parent: "air-coolers",
    filterable: ["energy_class", "warranty"],
    specs: ["airflow", "water_tank", "energy_class", "warranty"],
  },
  {
    slug: "low-power-coolers",
    name: "کولر آبی کم‌مصرف",
    description: "کولرهای آبی اینورتر با مصرف برق پایین برای فضاهای کوچک.",
    imageKey: "/images/air-cooler.webp",
    sortOrder: 2,
    parent: "air-coolers",
    filterable: ["energy_class", "warranty"],
    specs: ["airflow", "water_tank", "energy_class", "warranty"],
  },
  {
    slug: "wall-split",
    name: "اسپیلت دیواری",
    description: "اسپیلت‌های دیواری اینورتر با سرمایش و گرمایش سریع.",
    imageKey: "/images/split.png",
    sortOrder: 1,
    parent: "split-ac",
    filterable: ["panel_type", "energy_class", "warranty"],
    specs: ["cooling_capacity", "panel_type", "energy_class", "warranty"],
  },
  {
    slug: "smart-split",
    name: "اسپیلت هوشمند",
    description: "اسپیلت‌های دارای کنترل از طریق اپلیکیشن موبایل.",
    imageKey: "/images/split.png",
    sortOrder: 2,
    parent: "split-ac",
    filterable: ["panel_type", "energy_class", "warranty"],
    specs: ["cooling_capacity", "panel_type", "energy_class", "warranty"],
  },
  {
    slug: "panel-radiators",
    name: "رادیاتور پنلی",
    description: "رادیاتورهای پنلی فولادی با تبادل حرارتی بالا.",
    imageKey: "/images/radiator.png",
    sortOrder: 1,
    parent: "radiators",
    filterable: ["warranty"],
    specs: ["radiator_type", "heating_power", "warranty"],
  },
  {
    slug: "aluminum-radiators",
    name: "رادیاتور آلومینیومی",
    description: "رادیاتورهای آلومینیومی سبک با گرمایش سریع.",
    imageKey: "/images/radiator.png",
    sortOrder: 2,
    parent: "radiators",
    filterable: ["warranty"],
    specs: ["radiator_type", "heating_power", "warranty"],
  },
  {
    slug: "electric-towel-warmers",
    name: "حوله خشک‌کن برقی",
    description: "حوله خشک‌کن‌های برقی با ترموستات و نصب دیواری.",
    imageKey: "/images/towel-radiator.png",
    sortOrder: 1,
    parent: "towel-warmers",
    filterable: ["warranty"],
    specs: ["towel_type", "power_consumption", "warranty"],
  },
  {
    slug: "water-towel-warmers",
    name: "حوله خشک‌کن آبی",
    description: "حوله خشک‌کن‌های متصل به سیستم شوفاژ، بدون مصرف برق.",
    imageKey: "/images/towel-radiator.png",
    sortOrder: 2,
    parent: "towel-warmers",
    filterable: ["warranty"],
    specs: ["towel_type", "warranty"],
  },
];

const BRANDS = [
  { slug: "botan", name: "بوتان" },
  { slug: "snowa", name: "اسنوا" },
  { slug: "iran-radiator", name: "ایران رادیاتور" },
  { slug: "akhwan", name: "اخوان" },
  { slug: "pars-khazar", name: "پارس خزر" },
];

type VariantSeed = {
  sku: string;
  priceToman: number;
  compareAtToman?: number;
  stock: number;
  lowStockThreshold?: number;
  attributes?: Record<string, string>;
};

type ProductSeed = {
  slug: string;
  sku: string;
  name: string;
  brand: string;
  category: string;
  priceToman: number;
  compareAtToman?: number;
  stock: number;
  lowStockThreshold?: number;
  imageKey: string;
  shortDescription: string;
  longDescription: string;
  warrantyInfo: string;
  shippingInfo?: string;
  specs: Record<string, string | number>;
  variants?: VariantSeed[];
  faqs?: { question: string; answer: string }[];
};

const DEFAULT_SHIPPING = "ارسال به سراسر کشور؛ تهران ۲۴ تا ۴۸ ساعته و شهرستان‌ها ۲ تا ۴ روز کاری.";

const PRODUCTS: ProductSeed[] = [
  // ---------- بخاری ها ----------
  {
    slug: "botan-gas-heater-6000",
    sku: "BOT-GH-6000",
    name: "بخاری گازی دودکشی بوتان مدل ۶۰۰۰",
    brand: "botan",
    category: "gas-heaters",
    priceToman: 14_800_000,
    compareAtToman: 16_500_000,
    stock: 12,
    imageKey: "/images/heater.png",
    shortDescription: "بخاری گازی دودکشی با توان ۶۰۰۰ وات و پوشش‌دهی تا ۹۰ متر مربع، مناسب فضاهای بزرگ.",
    longDescription:
      "بخاری گازی دودکشی بوتان مدل ۶۰۰۰ با مشعل باکیفیت و بدنه مقاوم، گرمای یکنواخت و مطمئنی را برای فضاهای بزرگ فراهم می‌کند. ترموستات قابل تنظیم، مصرف بهینه گاز و طراحی ایمن با دودکش استاندارد از ویژگی‌های این مدل است.",
    warrantyInfo: "۲۴ ماه گارانتی شرکتی و خدمات پس از فروش سراسری",
    specs: { heating_tech: "گازی", heating_power: 6000, room_coverage: 90, energy_class: "B", warranty: "۲۴ ماه" },
    faqs: [
      {
        question: "این بخاری برای چه متراژی مناسب است؟",
        answer: "این مدل برای فضاهای تا ۹۰ متر مربع با ارتفاع سقف معمولی مناسب است.",
      },
      {
        question: "آیا نصب بخاری دودکشی نیاز به تأییدیه دارد؟",
        answer: "بله، نصب بخاری دودکشی باید توسط نصاب مجاز و با دودکش استاندارد انجام شود.",
      },
    ],
  },
  {
    slug: "akhwan-electric-heater-2000",
    sku: "AKH-EH-2000",
    name: "بخاری برقی اخوان مدل HE-2000",
    brand: "akhwan",
    category: "electric-heaters",
    priceToman: 4_250_000,
    compareAtToman: 4_900_000,
    stock: 30,
    imageKey: "/images/heater.png",
    shortDescription: "بخاری برقی ۲۰۰۰ وات با ترموستات قابل تنظیم و بدنه سرامیکی، بدون دود و کاملاً بی‌صدا.",
    longDescription:
      "بخاری برقی اخوان مدل HE-2000 با عناصر گرمایشی سرامیکی، گرمای مطبوع و سریعی تولید می‌کند. این بخاری نیازی به دودکش ندارد و برای اتاق خواب، اتاق کار و فضاهای تا ۳۵ متر مربع ایده‌آل است.",
    warrantyInfo: "۱۲ ماه گارانتی شرکتی",
    specs: { heating_tech: "برقی", heating_power: 2000, room_coverage: 35, energy_class: "A", warranty: "۱۲ ماه" },
    faqs: [
      {
        question: "آیا این بخاری ایمنی محافظ برق دارد؟",
        answer: "بله، این مدل دارای کلید حرارتی و محافظ قطع خودکار در برابر داغ‌شدن بیش از حد است.",
      },
    ],
  },
  {
    slug: "snowa-panel-heater-1200",
    sku: "SNW-PH-1200",
    name: "بخاری پنلی برقی اسنوا مدل SH-1200",
    brand: "snowa",
    category: "electric-heaters",
    priceToman: 2_890_000,
    stock: 4,
    lowStockThreshold: 5,
    imageKey: "/images/heater.png",
    shortDescription: "بخاری پنلی کم‌مصرف ۱۲۰۰ وات با رده انرژی A+ و نصب دیواری، مناسب اتاق‌های کوچک.",
    longDescription:
      "بخاری پنلی اسنوا مدل SH-1200 با تکنولوژی گرمایش سرامیکی کم‌مصرف، گرمای یکنواخت و بی‌صدا را در اتاق‌های کوچک تا ۲۰ متر مربع فراهم می‌کند. طراحی باریک و نصب دیواری آن فضای کمی اشغال می‌کند.",
    warrantyInfo: "۱۲ ماه گارانتی شرکتی",
    specs: { heating_tech: "برقی", heating_power: 1200, room_coverage: 20, energy_class: "A+", warranty: "۱۲ ماه" },
  },

  // ---------- کولر آبی ----------
  {
    slug: "snowa-air-cooler-5000",
    sku: "SNW-AC-5000",
    name: "کولر آبی سلولزی اسنوا مدل ۵۰۰۰",
    brand: "snowa",
    category: "cellulose-coolers",
    priceToman: 11_900_000,
    compareAtToman: 13_200_000,
    stock: 18,
    imageKey: "/images/air-cooler.webp",
    shortDescription: "کولر آبی سلولزی با شدت جریان هوای ۵۰۰۰ مترمکعب بر ساعت و مخزن ۶۰ لیتری، رده انرژی A+.",
    longDescription:
      "کولر آبی سلولزی اسنوا مدل ۵۰۰۰ با پوشال‌های سلولزی با دوام و موتور کم‌مصرف، خنک‌کننده‌ای اقتصادی برای خانه‌های تا ۱۲۰ متر مربع است. مخزن آب ۶۰ لیتری و بدنه گالوانیزه مقاوم از مزایای این مدل است.",
    warrantyInfo: "۲۴ ماه گارانتی شرکتی",
    specs: { airflow: 5000, water_tank: 60, energy_class: "A+", warranty: "۲۴ ماه" },
    faqs: [
      {
        question: "پوشال سلولزی چه مزیتی نسبت به پوشال چوبی دارد؟",
        answer: "پوشال سلولزی راندمان سرمایش بالاتر، دوام بیشتر و نیاز به نگهداری کمتری دارد.",
      },
      {
        question: "مخزن آب این کولر چند ساعت کار می‌کند؟",
        answer: "با مخزن ۶۰ لیتری، در مصرف متعارف حدود ۶ تا ۸ ساعت کار مداوم ممکن است.",
      },
    ],
  },
  {
    slug: "parskhazar-air-cooler-7000",
    sku: "PKZ-AC-7000",
    name: "کولر آبی سلولزی پارس خزر مدل ۷۰۰۰",
    brand: "pars-khazar",
    category: "cellulose-coolers",
    priceToman: 16_500_000,
    stock: 9,
    imageKey: "/images/air-cooler.webp",
    shortDescription: "کولر آبی پرقدرت ۷۰۰۰ با مخزن ۸۰ لیتری برای فضاهای بزرگ و سالن‌ها، رده انرژی A+.",
    longDescription:
      "کولر آبی سلولزی پارس خزر مدل ۷۰۰۰ با شدت جریان هوای بالا و پوشال‌های ضخیم، برای خنک‌سازی فضاهای بزرگ و نشیمن‌ها طراحی شده است. موتور آن دارای رده انرژی A+ و مصرف برق بهینه است.",
    warrantyInfo: "۲۴ ماه گارانتی شرکتی",
    specs: { airflow: 7000, water_tank: 80, energy_class: "A+", warranty: "۲۴ ماه" },
  },
  {
    slug: "parskhazar-air-cooler-3000",
    sku: "PKZ-AC-3000",
    name: "کولر آبی کم‌مصرف پارس خزر مدل ۳۰۰۰",
    brand: "pars-khazar",
    category: "low-power-coolers",
    priceToman: 9_750_000,
    stock: 0,
    imageKey: "/images/air-cooler.webp",
    shortDescription: "کولر آبی کم‌مصرف و کم‌صدا با رده انرژی A++ و جریان هوای ۳۰۰۰، مناسب اتاق‌ها و فضاهای کوچک.",
    longDescription:
      "کولر آبی کم‌مصرف پارس خزر مدل ۳۰۰۰ با موتور اینورتر و مصرف برق بسیار پایین، گزینه‌ای مناسب برای اتاق‌ها و فضاهای تا ۶۰ متر مربع است. صدای کم و مخزن ۴۵ لیتری از ویژگی‌های آن است.",
    warrantyInfo: "۱۲ ماه گارانتی شرکتی",
    specs: { airflow: 3000, water_tank: 45, energy_class: "A++", warranty: "۱۲ ماه" },
  },

  // ---------- اسپیلت ----------
  {
    slug: "snowa-split-12000",
    sku: "SNW-SP-12000",
    name: "اسپیلت دیواری ۱۲۰۰۰ اسنوا",
    brand: "snowa",
    category: "wall-split",
    priceToman: 38_500_000,
    compareAtToman: 42_000_000,
    stock: 7,
    imageKey: "/images/split.png",
    shortDescription: "کولر گازی اسپیلت ۱۲۰۰۰ BTU با تکنولوژی اینورتر، رده انرژی A++ و نصب دیواری.",
    longDescription:
      "اسپیلت دیواری ۱۲۰۰۰ اسنوا با کمپرسور اینورتر، سرمایش و گرمایش سریع و مصرف برق بهینه را فراهم می‌کند. عملکرد کم‌صدا، فیلتر تصفیه هوا و ریموت کنترل هوشمند از امکانات این مدل است.",
    warrantyInfo: "۳۶ ماه گارانتی کمپرسور و ۱۲ ماه قطعات",
    specs: { cooling_capacity: 12000, panel_type: "دیواری", energy_class: "A++", warranty: "۳۶ ماه" },
  },
  {
    slug: "snowa-split-24000",
    sku: "SNW-SP-24000",
    name: "اسپیلت دیواری ۲۴۰۰۰ اسنوا",
    brand: "snowa",
    category: "wall-split",
    priceToman: 61_900_000,
    stock: 5,
    imageKey: "/images/split.png",
    shortDescription: "اسپیلت ۲۴۰۰۰ BTU اینورتر برای سالن‌های بزرگ، رده انرژی A++ و عملکرد فوق کم‌صدا.",
    longDescription:
      "اسپیلت دیواری ۲۴۰۰۰ اسنوا برای فضاهای بزرگ تا ۸۰ متر مربع طراحی شده است. کمپرسور اینورتر رده A++، جریان هوای قوی و فیلترهای چندلایه از ویژگی‌های این مدل است.",
    warrantyInfo: "۳۶ ماه گارانتی کمپرسور و ۱۲ ماه قطعات",
    specs: { cooling_capacity: 24000, panel_type: "دیواری", energy_class: "A++", warranty: "۳۶ ماه" },
  },
  {
    slug: "akhwan-split-18000",
    sku: "AKH-SP-18000",
    name: "اسپیلت دیواری ۱۸۰۰۰ اخوان",
    brand: "akhwan",
    category: "smart-split",
    priceToman: 52_000_000,
    stock: 6,
    imageKey: "/images/split.png",
    shortDescription: "اسپیلت ۱۸۰۰۰ BTU اخوان در دو مدل استاندارد و هوشمند با کنترل از طریق موبایل.",
    longDescription:
      "اسپیلت دیواری ۱۸۰۰۰ اخوان با کمپرسور اینورتر و رده انرژی A++، انتخابی مطمئن برای اتاق‌های نشیمن و فضاهای تا ۶۰ متر مربع است. نسخه هوشمند امکان کنترل از طریق اپلیکیشن موبایل را فراهم می‌کند.",
    warrantyInfo: "۲۴ ماه گارانتی شرکتی",
    specs: { cooling_capacity: 18000, panel_type: "دیواری", energy_class: "A++", warranty: "۲۴ ماه" },
    variants: [
      {
        sku: "AKH-SP-18000-STD",
        priceToman: 52_000_000,
        stock: 4,
        attributes: { "مدل": "استاندارد" },
      },
      {
        sku: "AKH-SP-18000-SMART",
        priceToman: 56_500_000,
        compareAtToman: 59_000_000,
        stock: 2,
        attributes: { "مدل": "هوشمند (کنترل با موبایل)" },
      },
    ],
  },

  // ---------- پکیج ----------
  {
    slug: "botan-boiler-24kw",
    sku: "BOT-BL-24",
    name: "پکیج شوفاژ دیواری ۲۴ کیلووات بوتان",
    brand: "botan",
    category: "boilers",
    priceToman: 27_400_000,
    compareAtToman: 29_800_000,
    stock: 11,
    imageKey: "/images/boiler.png",
    shortDescription: "پکیج شوفاژ دیواری ۲۴ کیلووات با مبدل دوگانه، رده انرژی A و صفحه نمایش دیجیتال.",
    longDescription:
      "پکیج شوفاژ دیواری ۲۴ کیلووات بوتان با راندمان بالا و مبدل حرارتی دوگانه، آب گرم مصرفی و گرمایش ساختمان را به‌صورت هم‌زمان تأمین می‌کند. سیستم ایمنی چندگانه و کنترل دیجیتال دما از ویژگی‌های آن است.",
    warrantyInfo: "۲۴ ماه گارانتی شرکتی",
    specs: { heating_capacity_kw: 24, panel_type: "دیواری", energy_class: "A", warranty: "۲۴ ماه" },
    faqs: [
      {
        question: "پکیج ۲۴ کیلووات برای چند متر مربع مناسب است؟",
        answer: "این ظرفیت معمولاً برای آپارتمان‌ها و ساختمان‌های تا حدود ۱۲۰ متر مربع مناسب است.",
      },
    ],
  },
  {
    slug: "iranradiator-boiler-24kw",
    sku: "IRR-BL-24",
    name: "پکیج شوفاژ دیواری ۲۴ کیلووات ایران رادیاتور",
    brand: "iran-radiator",
    category: "boilers",
    priceToman: 25_900_000,
    stock: 6,
    imageKey: "/images/boiler.png",
    shortDescription: "پکیج دیواری ۲۴ کیلووات با رده انرژی A+، مصرف بهینه گاز و بدنه جمع‌وجور.",
    longDescription:
      "پکیج شوفاژ دیواری ۲۴ کیلووات ایران رادیاتور با طراحی جمع‌وجور و مصرف بهینه گاز، انتخابی اقتصادی برای آپارتمان‌ها است. مبدل استیل ضدزنگ و سیستم عیب‌یابی هوشمند از امکانات این مدل است.",
    warrantyInfo: "۲۴ ماه گارانتی شرکتی",
    specs: { heating_capacity_kw: 24, panel_type: "دیواری", energy_class: "A+", warranty: "۲۴ ماه" },
  },

  // ---------- رادیاتور ----------
  {
    slug: "iranradiator-panel-600-1000",
    sku: "IRR-RAD-6010",
    name: "رادیاتور پنلی ۶۰۰×۱۰۰۰ ایران رادیاتور",
    brand: "iran-radiator",
    category: "panel-radiators",
    priceToman: 8_200_000,
    stock: 25,
    imageKey: "/images/radiator.png",
    shortDescription: "رادیاتور پنلی فولادی با ابعاد ۶۰۰×۱۰۰۰ میلی‌متر و توان حرارتی ۱۲۰۰ وات.",
    longDescription:
      "رادیاتور پنلی ایران رادیاتور با فولاد باکیفیت و رنگ کوره‌ای، تبادل حرارتی بالا و دوام طولانی دارد. این مدل با ابعاد ۶۰۰×۱۰۰۰ میلی‌متر برای اتاق‌ها و فضاهای تا ۲۵ متر مربع مناسب است.",
    warrantyInfo: "۳۶ ماه گارانتی شرکتی",
    specs: { radiator_type: "پنلی", heating_power: 1200, warranty: "۳۶ ماه" },
  },
  {
    slug: "akhwan-aluminum-10",
    sku: "AKH-RAD-AL10",
    name: "رادیاتور آلومینیومی ۱۰ پره اخوان",
    brand: "akhwan",
    category: "aluminum-radiators",
    priceToman: 5_450_000,
    compareAtToman: 6_100_000,
    stock: 40,
    imageKey: "/images/radiator.png",
    shortDescription: "رادیاتور آلومینیومی ۱۰ پره با گرمایش سریع و وزن سبک، مناسب سیستم شوفاژ مرکزی.",
    longDescription:
      "رادیاتور آلومینیومی ۱۰ پره اخوان با رسانایی حرارتی بالای آلومینیوم، سریع‌ترین گرمایش را در میان رادیاتورها ارائه می‌دهد. وزن سبک و نصب آسان از مزایای این مدل است.",
    warrantyInfo: "۲۴ ماه گارانتی شرکتی",
    specs: { radiator_type: "آلومینیومی", heating_power: 1600, warranty: "۲۴ ماه" },
  },

  // ---------- حوله خشک کن ----------
  {
    slug: "parskhazar-towel-electric-600",
    sku: "PKZ-TW-600",
    name: "حوله خشک کن برقی ۶۰۰ وات پارس خزر",
    brand: "pars-khazar",
    category: "electric-towel-warmers",
    priceToman: 3_850_000,
    stock: 15,
    imageKey: "/images/towel-radiator.png",
    shortDescription: "حوله خشک‌کن برقی ۶۰۰ وات با ترموستات و نصب دیواری، گرمای مطبوع برای سرویس بهداشتی.",
    longDescription:
      "حوله خشک‌کن برقی پارس خزر با توان ۶۰۰ وات و المنت‌های باکیفیت، حوله‌ها را در کوتاه‌ترین زمان خشک و گرم می‌کند. بدنه گالوانیزه ضدزنگ و ترموستات ایمنی از ویژگی‌های این مدل است.",
    warrantyInfo: "۱۲ ماه گارانتی شرکتی",
    specs: { towel_type: "برقی", power_consumption: 600, warranty: "۱۲ ماه" },
  },
  {
    slug: "iranradiator-towel-water",
    sku: "IRR-TW-W1",
    name: "حوله خشک کن آبی ایران رادیاتور",
    brand: "iran-radiator",
    category: "water-towel-warmers",
    priceToman: 4_600_000,
    compareAtToman: 5_200_000,
    stock: 3,
    lowStockThreshold: 5,
    imageKey: "/images/towel-radiator.png",
    shortDescription: "حوله خشک‌کن آبی متصل به سیستم شوفاژ با بدنه آلومینیومی و گرمای یکنواخت.",
    longDescription:
      "حوله خشک‌کن آبی ایران رادیاتور به سیستم آب گرم شوفاژ متصل می‌شود و بدون مصرف برق، گرمای مطبوعی را در سرویس بهداشتی ایجاد می‌کند. بدنه آلومینیومی سبک و مقاوم است.",
    warrantyInfo: "۲۴ ماه گارانتی شرکتی",
    specs: { towel_type: "آبی", warranty: "۲۴ ماه" },
  },
];

const SEO_OVERRIDES: {
  entityType: "product" | "category";
  slug: string;
  title: string;
  description: string;
}[] = [
  {
    entityType: "product",
    slug: "snowa-air-cooler-5000",
    title: "خرید کولر آبی سلولزی اسنوا مدل ۵۰۰۰ | قیمت و مشخصات | تاسیسات مرکزی",
    description:
      "کولر آبی سلولزی اسنوا مدل ۵۰۰۰ با جریان هوای ۵۰۰۰ مترمکعب بر ساعت، مخزن ۶۰ لیتری و رده انرژی A+؛ خرید با قیمت مناسب و ارسال سریع.",
  },
  {
    entityType: "category",
    slug: "air-coolers",
    title: "کولر آبی | خرید انواع کولر آبی سلولزی و کم‌مصرف",
    description:
      "خرید انواع کولر آبی سلولزی و کم‌مصرف از برندهای اسنوا و پارس خزر؛ مقایسه قیمت، مشخصات و ارسال سریع در تاسیسات مرکزی.",
  },
];

function toRial(toman: number): number {
  return Math.round(toman * 10);
}

async function seed() {
  const db = getDb();

  await db.execute(sql`
    TRUNCATE TABLE
      product_relations, product_faqs, product_images, product_attribute_values,
      product_categories, product_variants, inventory_movements, inventory,
      products, category_attributes, attribute_options, attributes,
      categories, brands, media_assets, seo_meta, search_queries
    RESTART IDENTITY CASCADE
  `);

  // ---- Media assets from existing public/images files ----
  const imageKeys = Array.from(
    new Set([
      ...CATEGORIES.map((c) => c.imageKey),
      ...PRODUCTS.map((p) => p.imageKey),
      "/images/banner.png",
      "/images/smallbanner1.png",
      "/images/smallbanner2.png",
    ]),
  );
  const mediaValues = imageKeys.map((key) => {
    const filePath = path.join(process.cwd(), "public", key);
    const exists = existsSync(filePath);
    return {
      key,
      mimeType: key.endsWith(".webp") ? "image/webp" : "image/png",
      sizeBytes: exists ? statSync(filePath).size : 0,
      altText: key,
    };
  });
  const mediaRows = await db.insert(mediaAssets).values(mediaValues).returning({
    id: mediaAssets.id,
    key: mediaAssets.key,
  });
  const mediaByKey = new Map(mediaRows.map((m) => [m.key, m.id]));

  // ---- Categories (roots first, then subcategories that reference parent ids) ----
  const rootCategories = CATEGORIES.filter((c) => !c.parent);
  const childCategories = CATEGORIES.filter((c) => c.parent);
  const rootRows = await db
    .insert(categories)
    .values(
      rootCategories.map((c) => ({
        slug: c.slug,
        name: c.name,
        description: c.description,
        status: "published" as const,
        imageId: mediaByKey.get(c.imageKey) ?? null,
        sortOrder: c.sortOrder,
      })),
    )
    .returning({ id: categories.id, slug: categories.slug });
  const categoryBySlug = new Map(rootRows.map((c) => [c.slug, c.id]));

  const childRows = childCategories.length
    ? await db
        .insert(categories)
        .values(
          childCategories.map((c) => ({
            slug: c.slug,
            name: c.name,
            description: c.description,
            parentId: categoryBySlug.get(c.parent!)!,
            status: "published" as const,
            imageId: mediaByKey.get(c.imageKey) ?? null,
            sortOrder: c.sortOrder,
          })),
        )
        .returning({ id: categories.id, slug: categories.slug })
    : [];
  for (const row of childRows) categoryBySlug.set(row.slug, row.id);

  // ---- Attributes + options ----
  const attrRows = await db
    .insert(attributes)
    .values(
      ATTRIBUTES.map((a) => ({
        code: a.code,
        name: a.name,
        type: a.type,
        unit: a.unit ?? null,
      })),
    )
    .returning({ id: attributes.id, code: attributes.code });
  const attrByCode = new Map(attrRows.map((a) => [a.code, a.id]));

  const optionValues = ATTRIBUTES.flatMap((a) =>
    (a.options ?? []).map((value, index) => ({
      attributeId: attrByCode.get(a.code)!,
      value,
      sortOrder: index,
    })),
  );
  const optionRows = await db
    .insert(attributeOptions)
    .values(optionValues)
    .returning({
      id: attributeOptions.id,
      attributeId: attributeOptions.attributeId,
      value: attributeOptions.value,
    });
  const optionByAttrValue = new Map(
    optionRows.map((o) => [`${o.attributeId}:${normalizePersian(o.value)}`, o.id]),
  );

  // ---- Category attributes (specs + which are filterable) ----
  const catAttrValues = CATEGORIES.flatMap((c) =>
    c.specs.map((code, index) => ({
      categoryId: categoryBySlug.get(c.slug)!,
      attributeId: attrByCode.get(code)!,
      isFilterable: c.filterable.includes(code),
      sortOrder: index,
    })),
  );
  await db.insert(categoryAttributes).values(catAttrValues);

  // ---- Brands ----
  const brandRows = await db
    .insert(brands)
    .values(BRANDS.map((b) => ({ slug: b.slug, name: b.name })))
    .returning({ id: brands.id, slug: brands.slug });
  const brandBySlug = new Map(brandRows.map((b) => [b.slug, b.id]));

  // ---- Products ----
  const productIdBySlug = new Map<string, string>();

  for (const seedProduct of PRODUCTS) {
    const categoryName = CATEGORIES.find((c) => c.slug === seedProduct.category)!.name;
    const brandName = BRANDS.find((b) => b.slug === seedProduct.brand)!.name;

    const searchParts: string[] = [
      seedProduct.name,
      brandName,
      categoryName,
      seedProduct.shortDescription,
      ...Object.values(seedProduct.specs).map(String),
    ];

    const [productRow] = await db
      .insert(products)
      .values({
        slug: seedProduct.slug,
        sku: seedProduct.sku,
        name: seedProduct.name,
        brandId: brandBySlug.get(seedProduct.brand)!,
        status: "published",
        publishAt: new Date(),
        shortDescription: seedProduct.shortDescription,
        longDescription: seedProduct.longDescription,
        searchText: normalizePersian(searchParts.join(" ")),
        warrantyInfo: seedProduct.warrantyInfo,
        shippingInfo: seedProduct.shippingInfo ?? DEFAULT_SHIPPING,
      })
      .returning({ id: products.id });
    const productId = productRow.id;
    productIdBySlug.set(seedProduct.slug, productId);

    await db.insert(productCategories).values({
      productId,
      categoryId: categoryBySlug.get(seedProduct.category)!,
      isPrimary: true,
    });

    // A product in a subcategory is also reachable from its root category.
    const assignedCategory = CATEGORIES.find((c) => c.slug === seedProduct.category);
    if (assignedCategory?.parent) {
      await db.insert(productCategories).values({
        productId,
        categoryId: categoryBySlug.get(assignedCategory.parent)!,
        isPrimary: false,
      });
    }

    await db.insert(productImages).values({
      productId,
      mediaId: mediaByKey.get(seedProduct.imageKey)!,
      sortOrder: 0,
      altText: `${seedProduct.name} - تصویر اصلی`,
    });

    // Variants (default variant from the product-level price, then any extra variants).
    const variantList: VariantSeed[] = seedProduct.variants ?? [
      {
        sku: seedProduct.sku,
        priceToman: seedProduct.priceToman,
        compareAtToman: seedProduct.compareAtToman,
        stock: seedProduct.stock,
        lowStockThreshold: seedProduct.lowStockThreshold,
      },
    ];

    for (let i = 0; i < variantList.length; i += 1) {
      const variant = variantList[i];
      const [variantRow] = await db
        .insert(productVariants)
        .values({
          productId,
          sku: variant.sku,
          priceRial: toRial(variant.priceToman),
          compareAtRial: variant.compareAtToman ? toRial(variant.compareAtToman) : null,
          attributes: variant.attributes ?? {},
          isDefault: i === 0,
        })
        .returning({ id: productVariants.id });

      await db.insert(inventory).values({
        variantId: variantRow.id,
        onHand: variant.stock,
        reserved: 0,
        lowStockThreshold: variant.lowStockThreshold ?? 3,
      });

      if (variant.stock > 0) {
        await db.insert(inventoryMovements).values({
          variantId: variantRow.id,
          delta: variant.stock,
          type: "receipt",
          reason: "موجودی اولیه (seed)",
        });
      }
    }

    // Product-level specs (variantId null).
    for (const [code, value] of Object.entries(seedProduct.specs)) {
      const attributeId = attrByCode.get(code)!;
      const attrMeta = ATTRIBUTES.find((a) => a.code === code)!;
      await db.insert(productAttributeValues).values({
        productId,
        variantId: null,
        attributeId,
        valueText: attrMeta.type === "text" ? String(value) : null,
        valueNumber: attrMeta.type === "number" ? Number(value) : null,
        valueOptionId:
          attrMeta.type === "select"
            ? (optionByAttrValue.get(`${attributeId}:${normalizePersian(String(value))}`) ?? null)
            : null,
      });
    }

    if (seedProduct.faqs?.length) {
      await db.insert(productFaqs).values(
        seedProduct.faqs.map((faq, index) => ({
          productId,
          question: faq.question,
          answer: faq.answer,
          sortOrder: index,
        })),
      );
    }
  }

  // ---- Related products within the same root category ----
  const rootOf = (categorySlug: string): string => {
    const found = CATEGORIES.find((c) => c.slug === categorySlug);
    return found?.parent ?? categorySlug;
  };
  const relationValues: { productId: string; relatedId: string; type: "related" }[] = [];
  for (const root of rootCategories) {
    const inCategory = PRODUCTS.filter((p) => rootOf(p.category) === root.slug);
    for (const p of inCategory) {
      for (const other of inCategory) {
        if (other.slug === p.slug) continue;
        relationValues.push({
          productId: productIdBySlug.get(p.slug)!,
          relatedId: productIdBySlug.get(other.slug)!,
          type: "related",
        });
      }
    }
  }
  if (relationValues.length > 0) {
    await db.insert(productRelations).values(relationValues);
  }

  // ---- SEO overrides ----
  for (const override of SEO_OVERRIDES) {
    const entityId =
      override.entityType === "product"
        ? productIdBySlug.get(override.slug)
        : categoryBySlug.get(override.slug);
    if (!entityId) continue;
    await db.insert(seoMeta).values({
      entityType: override.entityType,
      entityId,
      title: override.title,
      description: override.description,
      robots: "index, follow",
    });
  }

  // Quick summary.
  const [{ count: productCount }] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(products);
  const [{ count: categoryCount }] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(categories);

  console.log(
    `Seed complete: ${categoryCount} categories, ${productCount} products, ${BRANDS.length} brands, ${ATTRIBUTES.length} attributes.`,
  );
}

seed()
  .catch((error) => {
    console.error("Seed failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await closeDb();
  });
