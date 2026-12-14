export { cn } from "cn";

export function toFarsiNumber({ n }: { n: string }) {
  const farsiDigits = ["۰", "۱", "۲", "۳", "۴", "۵", "۶", "۷", "۸", "۹"];

  return n
    .toString()
    .split("")
    .map((x: string) => farsiDigits[x as unknown as number] || x)
    .join("");
}
