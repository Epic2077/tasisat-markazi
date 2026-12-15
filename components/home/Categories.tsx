import { Grid2X2 } from "lucide-react";
import CategoriesCard from "./CategoriesCard";

export default function Categories() {
  const categories = [
    {
      id: 1,
      title: "بخاری ها",
      image: "/images/heater.png",
    },
    {
      id: 2,
      title: "کولر آبی",
      image: "/images/air-cooler.webp",
    },
    {
      id: 3,
      title: "اسپیلت",
      image: "/images/split.png",
    },
    {
      id: 4,
      title: "پکیج",
      image: "/images/boiler.png",
    },
    {
      id: 5,
      title: "رادیاتور",
      image: "/images/radiator.png",
    },
    {
      id: 6,
      title: "حوله خشک کن",
      image: "/images/towel-radiator.png",
    },
  ];
  return (
    <div className="flex rounded-3xl bg-secondary shadow-[0px_0px_50px_rgba(0,0,0,0.25)] w-full h-44 mt-5 border border-border/10 items-center justify-between">
      {categories.map((category) => (
        <div key={category.id} className="flex w-full">
          <CategoriesCard ImageSrc={category.image} title={category.title} />
        </div>
      ))}
      <div className="flex flex-col  items-center gap-8  hover:scale-105 duration-200">
        <div className="w-18 h-18 rounded-full bg-foreground/10 flex flex-col items-center justify-center mx-14 ">
          <Grid2X2 className="text-foreground size-6 " />
        </div>
        <p className="font-bold text-lg">مشاهده همه</p>
      </div>
    </div>
  );
}
