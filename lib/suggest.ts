import type { Category } from "./types";

const RULES: Array<[RegExp, Category]> = [
  [/blanket|heater|stufa|freddo|cold|پتو|بخاری|riscald/i, "heating"],
  [/water|acqua|litri|گالن|آب/i, "water"],
  [/food|cibo|ration|pasta|غذا/i, "food"],
  [/tent|tenda|shelter|shelter|سرپناه|چادر/i, "shelter"],
  [/kit|farmac|medicine|medicazione|دارو|کیت/i, "medical"],
];

/** Suggest a supply category from ordinary words. It does not read symptoms. */
export function suggestCategory(text: string): Category | null {
  const value = text.trim();
  if (value.length < 3) return null;
  for (const [pattern, category] of RULES) {
    if (pattern.test(value)) return category;
  }
  return null;
}
