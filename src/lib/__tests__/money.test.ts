import { describe, expect, it } from "vitest";
import {
  formatNumber,
  formatToman,
  groupNumber,
  rialToToman,
  tomanToRial,
} from "@/src/lib/money";

describe("money conversion", () => {
  it("converts Rial to Toman by dividing by 10", () => {
    expect(rialToToman(148_000_000)).toBe(14_800_000);
    expect(tomanToRial(14_800_000)).toBe(148_000_000);
  });

  it("rounds fractional Toman to a whole number", () => {
    expect(rialToToman(1235)).toBe(124);
  });
});

describe("number formatting", () => {
  it("groups thousands with the Persian separator", () => {
    expect(groupNumber(148000000)).toBe("148٬000٬000");
    expect(groupNumber(999)).toBe("999");
    expect(groupNumber(-1234)).toBe("−1٬234");
  });

  it("formats with Persian digits by default", () => {
    expect(formatNumber(148000000)).toBe("۱۴۸٬۰۰۰٬۰۰۰");
    expect(formatNumber(148000000, { persianDigits: false })).toBe("148٬000٬000");
  });

  it("formats stored Rial as Toman with the unit label", () => {
    expect(formatToman(148_000_000)).toBe("۱۴٬۸۰۰٬۰۰۰ تومان");
  });
});
