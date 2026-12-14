import { Phone, ShoppingCart, User } from "lucide-react";
import Logo from "../shared/Logo";
import { toFarsiNumber } from "@/lib/utils";
import { home } from "@/lib/context/Home";
import SearchBox from "../shared/SearchBox";

export default function Header() {
  return (
    <header className="bg-secondary-foreground text-secondary w-screen h-12 px-10 py-8 flex items-center justify-between">
      <div className="flex items-center gap-7">
        <Logo width={65} height={65} />
        <div className="flex items-center gap-3">
          <Phone className="size-4" />
          <span className="text-[14px]">
            {toFarsiNumber({ n: home.Phone[0] })}
          </span>
        </div>
        <div className="w-0.5 h-6 bg-secondary"></div>
        <p className="text-[14px]">
          پشتیبانی {toFarsiNumber({ n: "24" })} ساعته
        </p>
      </div>
      <SearchBox
        className="max-w-1/1 h-8 px-4 bg-secondary text-secondary-foreground shadow-inner "
        width="50%"
      />
      <p className="text-sm hover:text-accent duration-300 cursor-pointer">
        ورود / ثبت نام
      </p>
      <div className="flex items-center gap-6">
        <User className="hover:text-accent duration-300 cursor-pointer" />
        <ShoppingCart className="hover:text-accent duration-300 cursor-pointer" />
      </div>
    </header>
  );
}
