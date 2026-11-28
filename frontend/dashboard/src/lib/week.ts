import { z } from "zod";

export const dayHoursSchema = z.object({
  day: z.number(),
  opens: z.string(),
  closes: z.string(),
});
type DayHours = z.infer<typeof dayHoursSchema>;

export interface WeekRow {
  readonly open: boolean;
  readonly opens: string;
  readonly closes: string;
}

/** Seven form rows, indexed by weekday (0 = Sunday). */
export function toWeek(hours: readonly DayHours[]): WeekRow[] {
  return Array.from({ length: 7 }, (_, day) => {
    const entry = hours.find((item) => item.day === day);
    return {
      open: Boolean(entry),
      opens: entry?.opens ?? "09:00",
      closes: entry?.closes ?? "17:00",
    };
  });
}

/** Only open days are sent. Throws a readable error for impossible hours. */
export function fromWeek(rows: readonly WeekRow[]): DayHours[] {
  return rows.flatMap((row, day) => {
    if (!row.open) return [];
    if (!row.opens || !row.closes || row.opens >= row.closes) {
      throw new Error("Each open day must close after it opens.");
    }
    return [{ day, opens: row.opens, closes: row.closes }];
  });
}
