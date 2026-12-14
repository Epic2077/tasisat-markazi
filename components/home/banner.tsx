"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import Image from "next/image";
import { Button } from "../ui/button";
import { Badge } from "../ui/badge";

export default function Banner() {
  return (
    <div className="flex relative items-center  w-[95%] h-110  rounded-lg ">
      <Image
        src="/images/banner.png"
        alt="banner"
        // width={200}
        // height={400}
        fill
      />
      <div className="flex flex-col gap-6 mr-20 z-10">
        <Badge className="bg-accent py-4 mb-2 text-base px-5 border-amber-100 border-5 text-foreground font-bold">
          با کیفیت، مطمئن، اقتصادی
        </Badge>
        <h1 className="text-5xl font-black text-foreground">
          گرمای دلپذیر در زمستان
        </h1>
        <p className="text-2xl font-bold">
          انواع بخاری برقی و گازی با بهترین قیمت
        </p>
        <Button className="bg-accent text-foreground text-xl w-64 h-15 rounded-3xl font-bold hover:bg-accent/80 duration-200 ">
          مشاهده محصولات
          <ChevronLeft className="size-5 mr-2" />
        </Button>
      </div>
      <Button className="absolute inset-1 bg-foreground/60 hover:w-12 duration-200 w-10 h-10 flex items-center justify-center top-50  rounded-full mr-2">
        <ChevronRight className="text-background size-5" />
      </Button>
      <Button className="absolute inset-1 bg-foreground/60 hover:w-12 duration-200 w-10 h-10 flex items-center justify-center top-50  rounded-full mr-auto ml-2">
        <ChevronLeft className="text-background size-5" />
      </Button>
      <div className="absolute bottom-5 left-0 right-0">
        <div className="flex justify-center gap-2">
          <div className="w-3 h-3 bg-foreground/60 rounded-full flex items-center justify-center">
            <div className="w-1.5 h-1.5 bg-accent rounded-full"></div>
          </div>
          <div className="w-3 h-3 bg-foreground/60 rounded-full flex items-center justify-center"></div>
          <div className="w-3 h-3 bg-foreground/60 rounded-full flex items-center justify-center"></div>
        </div>
      </div>
    </div>
  );
}
