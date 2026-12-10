import { describe, expect, it } from "vitest";
import { DEFAULT_HOURS } from "../../src/db/seed";
import { formatTime } from "../../src/shared/format";
import {
  freeStartTimes,
  type SlotRules,
  segmentsFor,
} from "../../src/utils/slots";

const rules: SlotRules = {
  date: "2026-12-01",
  durationMinutes: 120,
  intervalMinutes: 30,
  salonHours: DEFAULT_HOURS,
  staffHours: DEFAULT_HOURS,
  holidays: [],
  busy: [],
  earliest: 0,
};

const clock = (starts: number[]) =>
  starts.map((start) => formatTime(new Date(start), "en"));

describe("freeStartTimes", () => {
  it("should end every appointment by closing time", () => {
    expect(clock(freeStartTimes(rules)).at(-1)).toBe("15:00");
  });

  it("should use the hours shared by the salon and the stylist", () => {
    const staffHours = [{ day: 2, opens: "12:00", closes: "20:00" }];

    const times = clock(freeStartTimes({ ...rules, staffHours }));

    expect([times[0], times.at(-1)]).toEqual(["12:00", "15:00"]);
  });

  it("should be closed on a weekday without hours", () => {
    // 2026-12-06 is a Sunday.
    expect(freeStartTimes({ ...rules, date: "2026-12-06" })).toEqual([]);
  });

  it.each([
    "2026-03-30",
    "2026-10-26",
  ])("should open at 09:00 salon time after a clock change (%s)", (date) => {
    expect(clock(freeStartTimes({ ...rules, date }))[0]).toBe("09:00");
  });
});

describe("segmentsFor", () => {
  it("should cover the whole appointment in 5-minute blocks", () => {
    expect(segmentsFor(0, 45)).toHaveLength(9);
  });
});
