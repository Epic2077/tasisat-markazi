import { toPersianDigits } from "./persian";

export const RIAL_PER_TOMAN = 10;
export const DEFAULT_CURRENCY_LABEL = "تومان";

/** Converts stored integer Rial to Toman for display. */
export function rialToToman(rial: number): number {
  return Math.round(rial / RIAL_PER_TOMAN);
}

/** Converts a Toman amount back to integer Rial (storage unit). */
export function tomanToRial(toman: number): number {
  return Math.round(toman * RIAL_PER_TOMAN);
}

/** Groups an integer with the Persian thousands separator «٬». */
export function groupNumber(value: number): string {
  const sign = value < 0 ? "−" : "";
  const digits = Math.abs(Math.trunc(value)).toString();
  return sign + digits.replace(/\B(?=(\d{3})+(?!\d))/g, "٬");
}

/** Formats a numeric amount with hundreds grouping and Persian digits. */
export function formatNumber(value: number, options?: { persianDigits?: boolean }): string {
  const grouped = groupNumber(value);
  return options?.persianDigits === false ? grouped : toPersianDigits(grouped);
}

/** Formats a stored integer Rial amount as a Persian Toman string. */
export function formatToman(rial: number): string {
  return `${formatNumber(rialToToman(rial))} ${DEFAULT_CURRENCY_LABEL}`;
}
