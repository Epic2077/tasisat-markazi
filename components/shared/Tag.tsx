import { cn } from "cn";
import { Badge } from "../ui/badge";

interface TagProps {
  type: "hot" | "new" | "sale";
  className?: string;
}

export default function Tag({ type, className }: TagProps) {
  return (
    <Badge
      className={cn(
        `px-4 py-3 rounded-full text-xs font-semibold ${
          type === "hot"
            ? "bg-destructive text-background"
            : type === "new"
              ? "bg-blue-500 text-background"
              : "bg-chart-1 text-background"
        }`,
        className,
      )}
    >
      {type === "hot" ? "پرفروش" : type === "new" ? "جدید" : "تخفیف ویژه"}
    </Badge>
  );
}
