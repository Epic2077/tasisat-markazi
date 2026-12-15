import Image from "next/image";

interface CategoriesCardProps {
  ImageSrc: string;
  title: string;
}

export default function CategoriesCard({
  ImageSrc,
  title,
}: CategoriesCardProps) {
  return (
    <div className="flex border-l-2 items-center justify-center w-full">
      <div className="flex flex-col gap-4 items-center justify-center hover:scale-105 duration-200">
        <div className="min-w-24 min-h-24  relative rounded-full bg-transparent flex items-center justify-center">
          <Image src={ImageSrc} alt={title} fill />
        </div>
        <h2 className="text-lg font-bold">{title}</h2>
      </div>
    </div>
  );
}
