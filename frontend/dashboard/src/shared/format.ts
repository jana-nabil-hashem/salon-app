import type { Locale } from "./constants";

/** Formats a USD price with Latin digits, without cents for whole amounts. */
export function formatPrice(amount: number, locale: Locale): string {
  return new Intl.NumberFormat(locale === "ar" ? "ar-LB-u-nu-latn" : "en-US", {
    style: "currency",
    currencyDisplay: "narrowSymbol",
    currency: "USD",
    minimumFractionDigits: Number.isInteger(amount) ? 0 : 2,
  }).format(amount);
}
