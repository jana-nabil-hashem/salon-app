"use client";

import { useQuery } from "@tanstack/react-query";
import { useLocale, useTranslations } from "next-intl";
import { fetchSlots } from "@/services/booking-api";
import {
  BOOKING_WINDOW_DAYS,
  formatTime,
  type Locale,
  type Slot,
  upcomingSalonDays,
} from "@/shared";
import { Choice, LoadError, Loading, Step } from "./parts";

interface TimeStepProps {
  readonly apiUrl: string;
  readonly serviceIds: readonly string[];
  readonly staffId: string;
  readonly date: string | null;
  readonly start: string | null;
  readonly onDate: (date: string) => void;
  readonly onStart: (start: string) => void;
  /** Loads the free times of a day; the public availability by default. */
  readonly loadSlots?: (date: string) => Promise<readonly Slot[]>;
  readonly title?: string;
}

/** Labels a YYYY-MM-DD calendar day without shifting it across time zones. */
function dayLabel(day: string, locale: Locale): string {
  return new Intl.DateTimeFormat(
    locale === "ar" ? "ar-LB-u-nu-latn" : "en-US",
    { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" },
  ).format(new Date(`${day}T00:00:00Z`));
}

export function TimeStep(props: TimeStepProps) {
  const t = useTranslations("booking");
  const locale = useLocale() as Locale; // the layout allows only known locales
  const { serviceIds, staffId, date } = props;
  const slots = useQuery({
    queryKey: ["slots", serviceIds.join(","), staffId, date],
    queryFn: () =>
      props.loadSlots
        ? props.loadSlots(date ?? "")
        : fetchSlots(props.apiUrl, { serviceIds, staffId, date: date ?? "" }),
    enabled: date !== null,
    staleTime: 0,
  });

  return (
    <Step title={props.title ?? t("chooseTime")}>
      <div className="flex flex-wrap gap-2">
        {upcomingSalonDays(BOOKING_WINDOW_DAYS).map((day) => (
          <Choice
            key={day}
            selected={date === day}
            onSelect={() => props.onDate(day)}
            className="rounded-full text-sm"
          >
            {dayLabel(day, locale)}
          </Choice>
        ))}
      </div>
      <div className="mt-5" aria-live="polite">
        {date === null ? null : slots.isPending ? (
          <Loading />
        ) : slots.isError ? (
          <LoadError onRetry={() => slots.refetch()} />
        ) : slots.data.length === 0 ? (
          <p className="text-ink-soft">{t("noSlots")}</p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {slots.data.map((slot) => (
              <Choice
                key={slot.start}
                selected={props.start === slot.start}
                onSelect={() => props.onStart(slot.start)}
                className="min-w-20 rounded-full text-sm"
              >
                <bdi dir="ltr">{formatTime(slot.start, locale)}</bdi>
              </Choice>
            ))}
          </div>
        )}
      </div>
    </Step>
  );
}
