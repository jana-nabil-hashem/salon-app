import { CURRENCY, type Locale, SALON_TIME_ZONE } from "./constants";

// Latin digits in both languages keep prices and times consistent.
const INTL_LOCALES: Record<Locale, string> = {
  en: "en-US",
  ar: "ar-LB-u-nu-latn",
};

/** Formats an instant as a long salon-time date, e.g. "Monday, November 30". */
export function formatDate(value: string | Date, locale: Locale): string {
  return new Intl.DateTimeFormat(INTL_LOCALES[locale], {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: SALON_TIME_ZONE,
  }).format(new Date(value));
}

/** Formats an instant as 24-hour salon time, e.g. "14:30". */
export function formatTime(value: string | Date, locale: Locale): string {
  return new Intl.DateTimeFormat(INTL_LOCALES[locale], {
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
    timeZone: SALON_TIME_ZONE,
  }).format(new Date(value));
}

/** Formats a price in the salon currency, without cents for whole amounts. */
export function formatPrice(amount: number, locale: Locale): string {
  return new Intl.NumberFormat(INTL_LOCALES[locale], {
    style: "currency",
    currencyDisplay: "narrowSymbol",
    currency: CURRENCY,
    minimumFractionDigits: Number.isInteger(amount) ? 0 : 2,
  }).format(amount);
}

/** Returns the salon's calendar date (YYYY-MM-DD) for an instant. */
export function toSalonDay(value: Date): string {
  return new Intl.DateTimeFormat("en-CA", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    timeZone: SALON_TIME_ZONE,
  }).format(value);
}

/** Returns consecutive salon calendar dates from today; safe across DST changes. */
export function upcomingSalonDays(
  count: number,
  now: Date = new Date(),
): string[] {
  const start = new Date(`${toSalonDay(now)}T00:00:00Z`);
  return Array.from({ length: count }, (_, offset) => {
    const day = new Date(start);
    day.setUTCDate(start.getUTCDate() + offset);
    return day.toISOString().slice(0, 10);
  });
}
