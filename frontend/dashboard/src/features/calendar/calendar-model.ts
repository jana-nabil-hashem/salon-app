import { useQuery } from "@tanstack/react-query";
import { z } from "zod";
import { type Booking, bookingSchema } from "@/features/bookings/booking-api";
import { salonDayStart, salonPosition, shiftDay } from "@/lib/format";
import { adminRequest } from "@/services/api";

export type View = "day" | "week" | "month";

/** The grid shows at least these hours; it grows for earlier or later bookings. */
export const DAY_START = 8 * 60;
export const DAY_END = 21 * 60;
/** Height of one hour in the day and week grids, in pixels. */
export const HOUR_HEIGHT = 60;

/** Monday of the week that holds `day`. */
export function weekStart(day: string): string {
  const weekday = new Date(`${day}T12:00:00Z`).getUTCDay();
  return shiftDay(day, -((weekday + 6) % 7), "day");
}

/** The days a view shows: one, a Monday-to-Sunday week, or six weeks. */
export function visibleDays(view: View, day: string): string[] {
  if (view === "day") return [day];
  const first =
    view === "week" ? weekStart(day) : weekStart(`${day.slice(0, 7)}-01`);
  const count = view === "week" ? 7 : 42;
  return Array.from({ length: count }, (_, i) => shiftDay(first, i, "day"));
}

const pageSchema = z.object({
  data: z.array(bookingSchema),
  meta: z.object({ totalPages: z.number() }),
});

/** Every booking (cancelled ones left out) from the first to the last day. */
export function useRangeBookings(days: string[], staffId: string) {
  const from = salonDayStart(days[0] ?? "");
  const to = salonDayStart(days.at(-1) ?? "", 1);
  return useQuery({
    queryKey: ["bookings", "calendar", from, to, staffId],
    queryFn: async () => {
      const all: Booking[] = [];
      for (let page = 1; ; page++) {
        const query = new URLSearchParams({
          from,
          to,
          limit: "100",
          page: String(page),
          ...(staffId && { staffId }),
        });
        const reply = pageSchema.parse(await adminRequest(`bookings?${query}`));
        all.push(...reply.data);
        if (page >= reply.meta.totalPages) break;
      }
      return all.filter((b) => b.status !== "cancelled");
    },
    refetchInterval: 60_000,
  });
}

/** A booking placed on the grid: its day, minutes and side-by-side lane. */
export interface Placed {
  readonly booking: Booking;
  readonly day: string;
  readonly start: number;
  readonly end: number;
  lane: number;
  lanes: number;
}

export function place(bookings: readonly Booking[]): Placed[] {
  return bookings.map((booking) => {
    const start = salonPosition(booking.start);
    const end = salonPosition(booking.end);
    return {
      booking,
      day: start.day,
      start: start.minutes,
      // A booking that ends after midnight is drawn to the end of its day.
      end: end.day === start.day ? end.minutes : 24 * 60,
      lane: 0,
      lanes: 1,
    };
  });
}

/** Puts overlapping bookings of one column side by side. */
export function arrangeLanes(items: Placed[]): Placed[] {
  const sorted = [...items].sort((a, b) => a.start - b.start || b.end - a.end);
  let group: Placed[] = [];
  let laneEnds: number[] = [];
  let groupEnd = -1;
  const close = () => {
    for (const item of group) item.lanes = laneEnds.length;
    group = [];
    laneEnds = [];
  };
  for (const item of sorted) {
    if (item.start >= groupEnd) close();
    let lane = laneEnds.findIndex((end) => end <= item.start);
    if (lane === -1) lane = laneEnds.push(0) - 1;
    laneEnds[lane] = item.end;
    item.lane = lane;
    group.push(item);
    groupEnd = Math.max(groupEnd, item.end);
  }
  close();
  return sorted;
}

/** Soft colors, one per stylist, that keep dark text readable. */
const PALETTE = [
  { bg: "#fbe4ea", border: "#b86b7e", text: "#5c2a38" },
  { bg: "#fcebd3", border: "#c28533", text: "#5e3c0e" },
  { bg: "#dcf0e5", border: "#3f9469", text: "#1b4a32" },
  { bg: "#dcebf8", border: "#3b7db3", text: "#1a405f" },
  { bg: "#ebe4f7", border: "#7b5bb0", text: "#3d2b62" },
  { bg: "#d8efec", border: "#2e8a81", text: "#154843" },
] as const;

export function stylistColor(key: string) {
  let hash = 0;
  for (const char of key) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return PALETTE[hash % PALETTE.length] ?? PALETTE[0];
}

export const toClock = (minutes: number): string =>
  `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
