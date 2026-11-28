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

/** Start of a salon calendar day, optionally some days later. */
export const salonDayStart = (day: string, addDays = 0): string =>
  dayjs.tz(`${day}T00:00`, SALON_TIME_ZONE).add(addDays, "day").toISOString();
