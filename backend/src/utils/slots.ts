import dayjs from "dayjs";
import timezone from "dayjs/plugin/timezone";
import utc from "dayjs/plugin/utc";
import type { DayHours } from "../models/common";
import { SALON_TIME_ZONE } from "../shared/constants";

dayjs.extend(utc);
dayjs.extend(timezone);

/** Appointments are reserved in blocks of this size. */
export const SEGMENT_MINUTES = 5;
const MINUTE = 60_000;

export interface Interval {
  readonly start: number;
  readonly end: number;
}

export interface SlotRules {
  /** Salon calendar day, "YYYY-MM-DD". */
  readonly date: string;
  readonly durationMinutes: number;
  readonly intervalMinutes: number;
  readonly salonHours: readonly DayHours[];
  readonly staffHours: readonly DayHours[];
  readonly holidays: readonly string[];
  /** Bookings and time off, in epoch milliseconds. */
  readonly busy: readonly Interval[];
  /** Start times before this instant are not offered. */
  readonly earliest: number;
}

const toMinutes = (time: string): number => {
  const [hours = 0, minutes = 0] = time.split(":").map(Number);
  return hours * 60 + minutes;
};

/** Converts a salon wall-clock time to an instant, honouring daylight saving. */
export function salonInstant(date: string, minutes: number): number {
  const clock = `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
  return dayjs.tz(`${date}T${clock}:00`, SALON_TIME_ZONE).valueOf();
}

/** Returns free start times (epoch ms) when both salon and stylist are working. */
export function freeStartTimes(rules: SlotRules): number[] {
  if (rules.holidays.includes(rules.date)) return [];
  const weekday = new Date(`${rules.date}T00:00:00Z`).getUTCDay();
  const salon = rules.salonHours.find((entry) => entry.day === weekday);
  const staff = rules.staffHours.find((entry) => entry.day === weekday);
  if (!salon || !staff) return [];

  const opens = Math.max(toMinutes(salon.opens), toMinutes(staff.opens));
  const closes = Math.min(toMinutes(salon.closes), toMinutes(staff.closes));
  const starts: number[] = [];

  for (
    let minute = opens;
    minute + rules.durationMinutes <= closes;
    minute += rules.intervalMinutes
  ) {
    const start = salonInstant(rules.date, minute);
    const end = start + rules.durationMinutes * MINUTE;
    const overlaps = rules.busy.some((b) => start < b.end && end > b.start);
    if (!overlaps && start > rules.earliest) starts.push(start);
  }
  return starts;
}

/** The segment instants an appointment occupies. */
export function segmentsFor(start: number, durationMinutes: number): Date[] {
  return Array.from(
    { length: Math.ceil(durationMinutes / SEGMENT_MINUTES) },
    (_, index) => new Date(start + index * SEGMENT_MINUTES * MINUTE),
  );
}
