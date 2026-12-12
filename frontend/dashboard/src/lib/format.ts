import dayjs from "dayjs";
import timezone from "dayjs/plugin/timezone";
import utc from "dayjs/plugin/utc";
import { SALON_TIME_ZONE } from "@/shared";

dayjs.extend(utc);
dayjs.extend(timezone);

/** All times in the CMS are salon time, wherever the admin is. */
export const formatDateTime = (iso: string): string =>
  dayjs(iso).tz(SALON_TIME_ZONE).format("ddd D MMM YYYY, HH:mm");

export const formatSalonTime = (iso: string): string =>
  dayjs(iso).tz(SALON_TIME_ZONE).format("HH:mm");

/** API instant to the value of a datetime-local input, in salon time. */
export const toSalonInput = (iso: string): string =>
  dayjs(iso).tz(SALON_TIME_ZONE).format("YYYY-MM-DDTHH:mm");

/** A datetime-local value typed as salon time, back to an API instant. */
export const fromSalonInput = (value: string): string =>
  dayjs.tz(value, SALON_TIME_ZONE).toISOString();

/** Today's salon calendar day, "YYYY-MM-DD". */
export const salonToday = (): string =>
  dayjs().tz(SALON_TIME_ZONE).format("YYYY-MM-DD");

/** A salon calendar day ("YYYY-MM-DD") shown with a dayjs format. */
export const formatDay = (day: string, format: string): string =>
  dayjs(`${day}T12:00`).format(format);

/** Adds days, weeks or months to a "YYYY-MM-DD" day. */
export const shiftDay = (
  day: string,
  amount: number,
  unit: "day" | "week" | "month",
): string => dayjs(`${day}T12:00`).add(amount, unit).format("YYYY-MM-DD");

/** The salon day and minutes after midnight of an API instant. */
export function salonPosition(iso: string): { day: string; minutes: number } {
  const local = dayjs(iso).tz(SALON_TIME_ZONE);
  return {
    day: local.format("YYYY-MM-DD"),
    minutes: local.hour() * 60 + local.minute(),
  };
}

/** Start of a salon calendar day, optionally some days later. */
export const salonDayStart = (day: string, addDays = 0): string =>
  dayjs.tz(`${day}T00:00`, SALON_TIME_ZONE).add(addDays, "day").toISOString();
