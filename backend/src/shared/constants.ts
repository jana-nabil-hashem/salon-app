export const SALON_TIME_ZONE = "Asia/Beirut";
export const CURRENCY = "USD";
export const BOOKING_WINDOW_DAYS = 14;
/** Customers can cancel or move a booking until this many hours before it. */
export const CHANGE_NOTICE_HOURS = 3;

export const LOCALES = ["en", "ar"] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = "en";
