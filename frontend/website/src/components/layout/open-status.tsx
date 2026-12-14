"use client";

import { useLocale, useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import { type Locale, SALON_TIME_ZONE } from "@/shared";

export interface DayHours {
  readonly day: number;
  readonly opens: string;
  readonly closes: string;
}

interface OpenStatusProps {
  readonly openingHours: readonly DayHours[];
  readonly holidays: readonly string[];
}

const toMinutes = (time: string) => {
  const [hours = 0, minutes = 0] = time.split(":").map(Number);
  return hours * 60 + minutes;
};

/** The salon's date, weekday and minutes after midnight, some days from now. */
function salonClock(now: Date, addDays = 0) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", {
      timeZone: SALON_TIME_ZONE,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    })
      .formatToParts(now)
      .map((part) => [part.type, part.value]),
  );
  const date = new Date(
    Date.UTC(Number(parts.year), Number(parts.month) - 1, Number(parts.day)),
  );
  date.setUTCDate(date.getUTCDate() + addDays);
  return {
    date: date.toISOString().slice(0, 10),
    weekday: date.getUTCDay(),
    minutes: Number(parts.hour) * 60 + Number(parts.minute),
    dayDate: date,
  };
}

type Status =
  | { kind: "open"; until: string }
  | { kind: "later"; at: string }
  | { kind: "other-day"; at: string; day: Date }
  | { kind: "closed" };

export function findStatus(props: OpenStatusProps, now: Date): Status {
  const hoursOn = (weekday: number, date: string) =>
    props.holidays.includes(date)
      ? undefined
      : props.openingHours.find((entry) => entry.day === weekday);

  const today = salonClock(now);
  const hours = hoursOn(today.weekday, today.date);
  if (hours) {
    const opens = toMinutes(hours.opens);
    const closes = toMinutes(hours.closes);
    if (today.minutes >= opens && today.minutes < closes) {
      return { kind: "open", until: hours.closes };
    }
    if (today.minutes < opens) return { kind: "later", at: hours.opens };
  }
  for (let add = 1; add <= 14; add++) {
    const next = salonClock(now, add);
    const nextHours = hoursOn(next.weekday, next.date);
    if (nextHours) {
      return { kind: "other-day", at: nextHours.opens, day: next.dayDate };
    }
  }
  return { kind: "closed" };
}

/** "Open · until 19:00" or when it opens next, live in salon time. */
export function OpenStatus(props: OpenStatusProps) {
  const t = useTranslations("openStatus");
  const locale = useLocale() as Locale;
  // Worked out in the browser only, so the cached page never shows old news.
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    setNow(new Date());
    const timer = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(timer);
  }, []);

  if (!now || props.openingHours.length === 0) return null;
  const status = findStatus(props, now);
  const open = status.kind === "open";
  const text =
    status.kind === "open"
      ? t("openUntil", { time: status.until })
      : status.kind === "later"
        ? t("opensToday", { time: status.at })
        : status.kind === "other-day"
          ? t("opensOn", {
              time: status.at,
              day: new Intl.DateTimeFormat(
                locale === "ar" ? "ar-LB-u-nu-latn" : "en-US",
                { weekday: "short", timeZone: "UTC" },
              ).format(status.day),
            })
          : t("closed");

  return (
    <span
      className={cn(
        "me-auto ms-2 hidden items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold lg:inline-flex",
        open ? "bg-green-100 text-green-800" : "bg-sand text-ink-soft",
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          "size-2 rounded-full",
          open ? "animate-pulse bg-green-600" : "bg-ink-soft/50",
        )}
      />
      <bdi>{text}</bdi>
    </span>
  );
}
