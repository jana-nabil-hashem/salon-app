import { describe, expect, it } from "vitest";
import {
  formatPrice,
  formatTime,
  toSalonDay,
  upcomingSalonDays,
} from "../../src/shared";

describe("salon time", () => {
  it("should use the Beirut calendar date when UTC is still on the previous day", () => {
    expect(toSalonDay(new Date("2026-11-30T22:30:00Z"))).toBe("2026-12-01");
  });

  it("should format winter and summer times with the matching offset", () => {
    expect(formatTime("2026-01-15T07:00:00Z", "en")).toBe("09:00");
    expect(formatTime("2026-07-15T06:00:00Z", "en")).toBe("09:00");
  });

  it.each([
    "2026-03-28T21:30:00Z",
    "2026-10-24T20:30:00Z",
  ])("should return unique consecutive days around a DST change (%s)", (now) => {
    const days = upcomingSalonDays(4, new Date(now));
    const gaps = days
      .slice(1)
      .map((day, i) => Date.parse(day) - Date.parse(days[i] ?? ""));
    expect(gaps).toEqual([86_400_000, 86_400_000, 86_400_000]);
    expect(days[0]).toBe(toSalonDay(new Date(now)));
  });
});

describe("formatPrice", () => {
  it("should hide cents only for whole amounts", () => {
    expect(formatPrice(25, "en")).toBe("$25");
    expect(formatPrice(25.5, "en")).toBe("$25.50");
  });

  it("should put the dollar sign after the number in Arabic", () => {
    expect(formatPrice(20, "ar")).toBe("20$");
    expect(formatPrice(1250.5, "ar")).toBe("1,250.50$");
  });
});
