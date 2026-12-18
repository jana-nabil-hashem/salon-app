"use client";

import { useLocale, useTranslations } from "next-intl";
import { useEffect, useRef } from "react";
import { buttonStyles } from "@/components/ui/button-styles";
import { Link } from "@/i18n/navigation";
import {
  type BookingConfirmation,
  formatPrice,
  formatTime,
  type Locale,
} from "@/shared";

interface SuccessProps {
  readonly booking: BookingConfirmation;
  readonly name: string;
  /** Starts a new booking for another person, same contact details. */
  readonly onAnother: () => void;
}

const SALON_ZONE = "Asia/Beirut";

/** Little hearts and sparkles that float up behind the tick. */
const SPARKLES = [
  { char: "✦", left: "8%", delay: "0ms" },
  { char: "♥", left: "22%", delay: "250ms" },
  { char: "✧", left: "38%", delay: "100ms" },
  { char: "♥", left: "62%", delay: "350ms" },
  { char: "✦", left: "78%", delay: "150ms" },
  { char: "✧", left: "92%", delay: "300ms" },
];

export function datePart(
  iso: string,
  locale: Locale,
  options: Intl.DateTimeFormatOptions,
): string {
  return new Intl.DateTimeFormat(
    locale === "ar" ? "ar-LB-u-nu-latn" : "en-US",
    { ...options, timeZone: SALON_ZONE },
  ).format(new Date(iso));
}

/** An .ics time stamp in UTC, such as 20261217T070000Z. */
function icsTime(date: Date): string {
  return date
    .toISOString()
    .replace(/[-:]/g, "")
    .replace(/\.\d{3}/, "");
}

/** Downloads the appointment as a calendar file for the phone's calendar. */
function addToCalendar(booking: BookingConfirmation, salon: string) {
  const start = new Date(booking.start);
  const end = new Date(start.getTime() + booking.durationMinutes * 60_000);
  const text = (value: string) => value.replace(/([,;\\])/g, "\\$1");
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Salon//Booking//EN",
    "BEGIN:VEVENT",
    `UID:${icsTime(start)}-${Math.random().toString(36).slice(2)}@salon`,
    `DTSTAMP:${icsTime(new Date())}`,
    `DTSTART:${icsTime(start)}`,
    `DTEND:${icsTime(end)}`,
    `SUMMARY:${text(`${salon}: ${booking.serviceName}`)}`,
    `DESCRIPTION:${text(booking.staffName)}`,
    "BEGIN:VALARM",
    "TRIGGER:-PT2H",
    "ACTION:DISPLAY",
    `DESCRIPTION:${text(salon)}`,
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
  ];
  const file = new Blob([lines.join("\r\n")], { type: "text/calendar" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(file);
  link.download = "appointment.ics";
  link.click();
  URL.revokeObjectURL(link.href);
}

/** The animated tick and heading that open a confirmation. */
export function Celebration({
  title,
  subtitle,
}: {
  readonly title: string;
  readonly subtitle: string;
}) {
  const heading = useRef<HTMLHeadingElement>(null);

  // Move focus so screen readers announce the result, and bring it into view.
  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
    heading.current?.scrollIntoView({ block: "center" });
  }, []);

  return (
    <>
      <div className="relative mx-auto h-28 w-full max-w-xs">
        {SPARKLES.map((sparkle) => (
          <span
            key={sparkle.left}
            aria-hidden="true"
            className="animate-float-up absolute bottom-4 text-lg text-rose"
            style={{ left: sparkle.left, animationDelay: sparkle.delay }}
          >
            {sparkle.char}
          </span>
        ))}
        <span
          aria-hidden="true"
          className="animate-ring absolute inset-x-0 top-2 mx-auto h-24 w-24 rounded-full bg-rose/40"
        />
        <span
          aria-hidden="true"
          className="animate-pop absolute inset-x-0 top-2 mx-auto flex h-24 w-24 items-center justify-center rounded-full bg-rose-dark text-5xl text-white shadow-lg"
        >
          ✓
        </span>
      </div>

      <h2
        ref={heading}
        tabIndex={-1}
        className="font-display animate-rise mt-4 text-4xl text-rose-deep focus:outline-none"
      >
        {title}
      </h2>
      <p className="animate-rise mt-2 text-lg text-ink-soft">{subtitle}</p>
    </>
  );
}

export function Success({ booking, name, onAnother }: SuccessProps) {
  const t = useTranslations();
  const locale = useLocale() as Locale; // the layout allows only known locales
  const firstName = name.trim().split(/\s+/)[0] ?? "";
  const services = booking.serviceName.split(" + ");
  const end = new Date(
    new Date(booking.start).getTime() + booking.durationMinutes * 60_000,
  ).toISOString();

  return (
    <div className="mt-10 pb-20 text-center">
      <Celebration
        title={t("booking.confirmedTitle")}
        subtitle={
          firstName
            ? t("booking.seeYou", { name: firstName })
            : t("booking.seeYouNoName")
        }
      />

      <div
        className="animate-rise mt-8 overflow-hidden rounded-3xl bg-white text-start shadow-md"
        style={{ animationDelay: "150ms" }}
      >
        <div className="flex items-center gap-5 bg-blush p-5">
          <div className="w-20 shrink-0 overflow-hidden rounded-2xl bg-white text-center shadow-sm">
            <p className="bg-rose-dark py-1 text-xs font-semibold tracking-wide text-white uppercase">
              {datePart(booking.start, locale, { month: "short" })}
            </p>
            <p className="font-display py-1 text-3xl text-rose-deep">
              {datePart(booking.start, locale, { day: "numeric" })}
            </p>
          </div>
          <div className="min-w-0">
            <p className="font-semibold">
              {datePart(booking.start, locale, {
                weekday: "long",
                day: "numeric",
                month: "long",
              })}
            </p>
            <p className="font-display text-2xl text-rose-dark">
              <bdi dir="ltr">
                {formatTime(booking.start, locale)} – {formatTime(end, locale)}
              </bdi>
            </p>
          </div>
        </div>

        <dl className="grid gap-4 p-5">
          <div>
            <dt className="text-xs font-semibold tracking-wide text-ink-soft uppercase">
              {services.length > 1
                ? t("booking.services")
                : t("booking.service")}
            </dt>
            <dd className="mt-1 grid gap-1">
              {services.map((service) => (
                <span key={service} className="flex items-center gap-2">
                  <span aria-hidden="true" className="text-rose-dark">
                    ✦
                  </span>
                  <bdi className="font-semibold">{service}</bdi>
                </span>
              ))}
            </dd>
          </div>
          <div className="flex items-center gap-3">
            <span
              aria-hidden="true"
              className="font-display flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-blush text-xl text-rose-deep"
            >
              {booking.staffName.charAt(0)}
            </span>
            <div>
              <dt className="text-xs font-semibold tracking-wide text-ink-soft uppercase">
                {t("booking.stylist")}
              </dt>
              <dd className="font-semibold">
                <bdi>{booking.staffName}</bdi>
              </dd>
            </div>
          </div>
          <div className="flex items-end justify-between gap-3 border-t border-dashed border-sand pt-4">
            <div>
              <dt className="text-xs font-semibold tracking-wide text-ink-soft uppercase">
                {t("booking.total")}
              </dt>
              <dd className="text-sm text-ink-soft">
                {t("services.minutes", { count: booking.durationMinutes })}
              </dd>
            </div>
            <dd className="font-display text-3xl text-rose-dark">
              <bdi>{formatPrice(booking.price, locale)}</bdi>
            </dd>
          </div>
        </dl>
      </div>

      <p className="animate-rise mt-5 flex items-start justify-center gap-2 text-sm text-ink-soft">
        <span aria-hidden="true">✉</span>
        {t("booking.emailNote")}
      </p>

      <div className="mt-6 grid gap-3 sm:grid-cols-2">
        <button
          type="button"
          onClick={() => addToCalendar(booking, t("common.brand"))}
          className={buttonStyles("primary")}
        >
          {t("booking.addToCalendar")}
        </button>
        <Link href="/" className={buttonStyles("outline")}>
          {t("notFound.home")}
        </Link>
        <button
          type="button"
          onClick={onAnother}
          className={buttonStyles("outline", "sm:col-span-2")}
        >
          {t("booking.bookAnother")}
        </button>
      </div>
      <p className="mt-2 text-center text-xs text-ink-soft">
        {t("booking.bookAnotherHint")}
      </p>
    </div>
  );
}
