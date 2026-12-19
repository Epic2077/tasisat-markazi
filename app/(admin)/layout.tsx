import type { Metadata } from "next";
import { Vazirmatn } from "next/font/google";
import "../globals.css";

const vazirMatn = Vazirmatn({
  variable: "--font-vazir-matn",
  subsets: ["arabic"],
});

export const metadata: Metadata = {
  title: {
    default: "پنل مدیریت | تاسیسات مرکزی",
    template: "%s | پنل مدیریت",
  },
  robots: { index: false, follow: false },
};

export default function AdminRootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="fa"
      dir="rtl"
      className={`${vazirMatn.variable} h-full antialiased vazir-matn`}
    >
      <body className="min-h-full bg-background text-foreground">{children}</body>
    </html>
  );
}
