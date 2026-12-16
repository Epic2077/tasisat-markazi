import type { Route } from "next";

export const home = {
  Phone: ["021-12345678"],
};

// Product-category quick links for the navigation dropdown. These are
// placeholder records until Phase 1 wires navigation to the catalog DB.
export const components: {
  title: string;
  href: Route;
  description: string;
}[] = [
  {
    title: "بخاری ها",
    href: "/products",
    description: "بخاری برقی و گازی، شومینه و هیتر",
  },
  {
    title: "کولر آبی",
    href: "/products",
    description: "کولرهای آبی با ظرفیت های مختلف",
  },
  {
    title: "اسپیلت",
    href: "/products",
    description: "کولر گازی و اسپیلت دیواری",
  },
  {
    title: "پکیج",
    href: "/products",
    description: "پکیج شوفاژ دیواری",
  },
  {
    title: "رادیاتور",
    href: "/products",
    description: "رادیاتور و شوفاژ",
  },
  {
    title: "حوله خشک کن",
    href: "/products",
    description: "رادیاتور حوله خشک کن",
  },
];
