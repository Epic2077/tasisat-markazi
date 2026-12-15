import { Heart, ShoppingCart } from "lucide-react";
import Image from "next/image";
import Tag from "../shared/Tag";
import { toFarsiNumber } from "@/lib/utils";
import { Button } from "../ui/button";

interface HomeProductCardProps {
  title: string;
  img: string;
  tag?: "hot" | "new" | "sale";
  price: number;
}

export default function HomeProductCard({
  title,
  img,
  tag,
  price,
}: HomeProductCardProps) {
  return (
    <div className=" relative flex flex-col items-center w-84 h-110 bg-card p-8 rounded-3xl">
      <div className="absolute top-0 left-0 w-full rounded-3xl z-1 bg-transparent flex items-center justify-between px-2 py-2">
        {tag && <Tag type={tag} className="" />}
        <div className="z-10 w-10 h-10 p-3 bg-foreground/10 text-foreground rounded-full flex items-center justify-center">
          <Heart />
        </div>
      </div>
      <div className="relative w-64 h-64 flex items-center justify-center ">
        <Image src={img} alt={title} fill />
      </div>
      <div className="flex flex-col gap-4 mt-4">
        <h3 className="text-xl font-bold text-center">{title}</h3>
        <p className="text-lg font-bold text-center">
          {toFarsiNumber({ n: price.toLocaleString() })} تومان
        </p>
        <Button className="py-4 px-4">
          <ShoppingCart />
          افزودن به سبد خرید
        </Button>
      </div>
    </div>
  );
}
