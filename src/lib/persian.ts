const PERSIAN_DIGITS = ["۰", "۱", "۲", "۳", "۴", "۵", "۶", "۷", "۸", "۹"];

const ARABIC_INDIC_DIGITS = "٠١٢٣٤٥٦٧٨٩";

/**
 * Converts ASCII digits in a value to Persian digits. Non-digit characters
 * (thousand separators, minus signs, letters) pass through unchanged.
 */
export function toPersianDigits(input: string | number): string {
  return String(input).replace(/[0-9]/g, (d) => PERSIAN_DIGITS[Number(d)]);
}

/**
 * Normalizes Persian/Arabic text for search matching:
 * - strips diacritics (harakat) and tatweel
 * - turns ZWNJ/ZWJ/soft hyphen into a single space (so «کولرآبی» matches «کولر آبی»)
 * - unifies Arabic/Persian letter variants (ي→ی، ك→ک، ة/ۀ→ه، أ/إ/آ→ا، ؤ→و)
 * - converts Persian/Arabic digits to ASCII
 * - lowercases Latin and collapses whitespace
 */
export function normalizePersian(input: string): string {
  return input
    .normalize("NFC")
    .replace(/[\u064B-\u065F\u0670\u0640]/g, "")
    .replace(/[\u200c\u200d\u00ad]/g, " ")
    .replace(/[يى]/g, "ی")
    .replace(/ك/g, "ک")
    .replace(/[ةۀ]/g, "ه")
    .replace(/[أإآ]/g, "ا")
    .replace(/ؤ/g, "و")
    .replace(/[۰-۹]/g, (d) => String(PERSIAN_DIGITS.indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String(ARABIC_INDIC_DIGITS.indexOf(d)))
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

/** Splits a query into normalized search tokens (empty tokens dropped). */
export function tokenizePersian(input: string): string[] {
  const normalized = normalizePersian(input);
  return normalized.length === 0 ? [] : normalized.split(" ");
}
