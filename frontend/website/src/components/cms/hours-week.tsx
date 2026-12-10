"use client";

import { useLocale, useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { buttonStyles } from "@/components/ui/button-styles";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { SALON_TIME_ZONE } from "@/shared/constants";

interface DayHours {
  readonly day: number;
  readonly opens: string;
  readonly closes: string;
}

/** Monday first, Sunday last. */
const WEEK = [1, 2, 3, 4, 5, 6, 0];

/** Names a weekday (0 = Sunday); 1 January 2023 was a Sunday. */
const weekdayName = (day: number, locale: string, width: "long" | "short") =>
  new Intl.DateTimeFormat(locale === "ar" ? "ar-LB" : "en-US", {
    weekday: width,
    timeZone: "UTC",
  }).format(new Date(Date.UTC(2023, 0, 1 + day)));

const toMinutes = (time: string) => {
  const [h, m] = time.split(":").map(Number);
  return (h ?? 0) * 60 + (m ?? 0);
};

/** The weekday and minutes since midnight in the salon's time zone. */
function salonNow(): { day: number; minutes: number } {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: SALON_TIME_ZONE,
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date());
  const get = (type: string) => parts.find((p) => p.type === type)?.value;
  const day = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(
    get("weekday") ?? "",
  );
  return {
    day,
    minutes: Number(get("hour")) * 60 + Number(get("minute")),
  };
}

type Status =
  | { open: true; closes: string }
  | { open: false; opens: string; inDays: number; day: number }
  | null;

function currentStatus(items: readonly DayHours[]): Status {
  const now = salonNow();
  const today = items.find((h) => h.day === now.day);
  if (
    today &&
    now.minutes >= toMinutes(today.opens) &&
    now.minutes < toMinutes(today.closes)
  )
    return { open: true, closes: today.closes };
  if (today && now.minutes < toMinutes(today.opens))
    return { open: false, opens: today.opens, inDays: 0, day: now.day };
  for (let inDays = 1; inDays <= 7; inDays++) {
    const day = (now.day + inDays) % 7;
    const next = items.find((h) => h.day === day);
    if (next) return { open: false, opens: next.opens, inDays, day };
  }
  return null;
}

export function HoursWeek({ items }: { readonly items: readonly DayHours[] }) {
  const t = useTranslations("hours");
  const locale = useLocale();
  // Worked out in the browser, so a cached page never shows a stale "now".
  const [status, setStatus] = useState<Status>(null);
  const [today, setToday] = useState<number | null>(null);

  useEffect(() => {
    const update = () => {
      setStatus(currentStatus(items));
      setToday(salonNow().day);
    };
    update();
    const timer = setInterval(update, 60_000);
    return () => clearInterval(timer);
  }, [items]);

  return (
    <div className="grid gap-5 lg:grid-cols-[18rem_1fr]">
      <div className="flex flex-col justify-between gap-6 rounded-3xl bg-rose-dark p-6 text-white shadow-md">
        <div aria-live="polite">
          {status ? (
            <>
              <p className="flex items-center gap-2 text-sm font-semibold tracking-wide uppercase">
                <span
                  aria-hidden="true"
                  className={cn(
                    "size-2.5 rounded-full",
                    status.open
                      ? "animate-pulse bg-emerald-300"
                      : "bg-white/50",
                  )}
                />
                {status.open ? t("openNow") : t("closedNow")}
              </p>
              <p className="font-display mt-3 text-2xl leading-snug">
                {status.open
                  ? t("closesAt", { time: status.closes })
                  : status.inDays === 0
                    ? t("opensToday", { time: status.opens })
                    : status.inDays === 1
                      ? t("opensTomorrow", { time: status.opens })
                      : t("opensOn", {
                          day: weekdayName(status.day, locale, "long"),
                          time: status.opens,
                        })}
              </p>
            </>
          ) : (
            <p className="font-display text-2xl leading-snug">{t("visit")}</p>
          )}
        </div>
        <Link href="/book" className={buttonStyles("light", "w-full")}>
          {t("book")}
        </Link>
      </div>

      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
        {WEEK.map((day) => {
          const open = items.find((entry) => entry.day === day);
          const isToday = day === today;
          return (
            <li
              key={day}
              aria-current={isToday ? "date" : undefined}
              className={cn(
                "relative flex flex-col items-center justify-center gap-1 rounded-2xl px-2 py-5 text-center transition",
                open ? "bg-white shadow-sm" : "bg-sand/70 text-ink-soft",
                isToday && "ring-2 ring-rose-dark",
              )}
            >
              {isToday && (
                <span className="absolute -top-2.5 rounded-full bg-rose-dark px-2.5 py-0.5 text-[11px] font-semibold text-white">
                  {t("today")}
                </span>
              )}
              <span className="text-sm font-semibold">
                {weekdayName(day, locale, "long")}
              </span>
              {open ? (
                <span className="font-display text-lg text-rose-deep">
                  <bdi dir="ltr" className="block leading-tight">
                    {open.opens}
                  </bdi>
                  <span aria-hidden="true" className="block text-xs text-rose">
                    —
                  </span>
                  <span className="sr-only"> – </span>
                  <bdi dir="ltr" className="block leading-tight">
                    {open.closes}
                  </bdi>
                </span>
              ) : (
                <span className="text-sm italic">{t("closed")}</span>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
