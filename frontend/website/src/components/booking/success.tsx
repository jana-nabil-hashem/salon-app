"use client";

import { useLocale, useTranslations } from "next-intl";
import { useEffect, useRef } from "react";
import { buttonStyles } from "@/components/ui/button-styles";
import { Link } from "@/i18n/navigation";
import {
  type BookingConfirmation,
  formatDate,
  formatPrice,
  formatTime,
  type Locale,
} from "@/shared";

export function Success({
  booking,
}: {
  readonly booking: BookingConfirmation;
}) {
  const t = useTranslations();
  const locale = useLocale() as Locale; // the layout allows only known locales
  const heading = useRef<HTMLHeadingElement>(null);

  // Move focus so screen readers announce the result.
  useEffect(() => heading.current?.focus(), []);

  return (
    <div className="animate-rise mt-10 text-center">
      <span
        aria-hidden="true"
        className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-blush text-3xl text-rose-deep focus:outline-none"
      >
        ✓
      </span>
      <h2
        ref={heading}
        tabIndex={-1}
        className="font-display mt-4 text-3xl text-rose-deep"
      >
        {t("booking.confirmed")}
      </h2>
      <div className="mt-6 rounded-3xl bg-white p-6 text-start shadow-sm">
        <p className="font-semibold">
          <bdi>{booking.serviceName}</bdi>
        </p>
        <p className="text-sm text-ink-soft">
          {t("services.minutes", { count: booking.durationMinutes })} ·{" "}
          <bdi>{formatPrice(booking.price, locale)}</bdi>
        </p>
        <p className="mt-4">
          <bdi>{booking.staffName}</bdi>
        </p>
        <p>
          {formatDate(booking.start, locale)} ·{" "}
          <bdi dir="ltr">{formatTime(booking.start, locale)}</bdi>
        </p>
      </div>
      <p className="mt-4 text-sm text-ink-soft">{t("booking.emailNote")}</p>
      <Link href="/" className={buttonStyles("primary", "mt-6")}>
        {t("notFound.home")}
      </Link>
    </div>
  );
}
