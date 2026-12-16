import { describe, expect, it } from "vitest";
import {
  normalizePersian,
  toPersianDigits,
  tokenizePersian,
} from "@/src/lib/persian";

describe("toPersianDigits", () => {
  it("converts ASCII digits to Persian digits", () => {
    expect(toPersianDigits(1234567890)).toBe("۱۲۳۴۵۶۷۸۹۰");
  });

  it("leaves separators and letters untouched", () => {
    expect(toPersianDigits("15,000,000 تومان")).toBe("۱۵,۰۰۰,۰۰۰ تومان");
  });
});

describe("normalizePersian", () => {
  it("unifies Arabic ي and ك with Persian ی and ک", () => {
    expect(normalizePersian("كولر آبي")).toBe("کولر ابی");
  });

  it("turns ZWNJ into a space so کولرآبی matches کولر آبی", () => {
    expect(normalizePersian("کولر\u200cآبی")).toBe("کولر ابی");
    expect(normalizePersian("کولر آبی")).toBe("کولر ابی");
  });

  it("strips diacritics and tatweel", () => {
    expect(normalizePersian("بخَاریِ گـــازی")).toBe("بخاری گازی");
  });

  it("normalizes آ/أ/إ to ا and ة to ه", () => {
    expect(normalizePersian("آب‌گرم‌کن")).toBe("اب گرم کن");
    expect(normalizePersian("بخارى")).toBe("بخاری");
  });

  it("converts Persian and Arabic-Indic digits to ASCII", () => {
    expect(normalizePersian("کولر ۵۰۰۰")).toBe("کولر 5000");
    expect(normalizePersian("کولر ٥٠٠٠")).toBe("کولر 5000");
  });

  it("lowercases Latin and collapses whitespace", () => {
    expect(normalizePersian("  SPLIT   12000  BTU ")).toBe("split 12000 btu");
  });

  it("tokenizes a query into normalized tokens", () => {
    expect(tokenizePersian("کولر آبی ۵۰۰۰")).toEqual(["کولر", "ابی", "5000"]);
    expect(tokenizePersian("   ")).toEqual([]);
  });
});
