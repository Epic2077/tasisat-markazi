export { cn } from "cn";
export { toPersianDigits } from "@/src/lib/persian";

/** @deprecated Prefer `toPersianDigits` from `@/src/lib/persian`. */
export function toFarsiNumber({ n }: { n: string | number }): string {
  const farsiDigits = ["۰", "۱", "۲", "۳", "۴", "۵", "۶", "۷", "۸", "۹"];
  return n
    .toString()
    .split("")
    .map((x) => (/^[0-9]$/.test(x) ? farsiDigits[Number(x)] : x))
    .join("");
}
