import type { HomeTrust } from "@/src/services/catalog";
import { Headphones, Recycle, ShieldCheck, Truck } from "lucide-react";
import TrustCard from "./TrustCard";

const TRUST_VALUES = [
  {
    slug: "guarantee",
    icon: <ShieldCheck className="size-10" />,
    name: "ضمانت کالا",
    description: "با خیال آسوده بخرید",
  },
  {
    slug: "fast-delivery",
    icon: <Truck className="size-10" />,
    name: "ارسال سریع",
    description: "در کمترین زمان",
  },
  {
    slug: "support",
    icon: <Headphones className="size-10" />,
    name: "پشتیبانی ۲۴ ساعته",
    description: "در تمام مراحل خرید",
  },
  {
    slug: "return",
    icon: <Recycle className="size-10" />,
    name: "7 روز ضمانت بازگشت",
    description: "در صورت عدم رضایت",
  },
];

export default function HomeTrust() {
  return (
    <div className="flex items-center justify-between bg-muted-foreground/10 p-5 rounded-3xl">
      {TRUST_VALUES.map((trustCard, index) => (
        <div key={trustCard.slug} className="flex items-center gap-18">
          <TrustCard trustCard={trustCard} />
          {index < TRUST_VALUES.length - 1 && (
            <div className="h-10 w-0.5 bg-muted-foreground/30"></div>
          )}
        </div>
      ))}
    </div>
  );
}
