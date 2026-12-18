"use client";

import { useLocale, useTranslations } from "next-intl";
import { buttonStyles } from "@/components/ui/button-styles";
import { Link } from "@/i18n/navigation";
import {
  formatPrice,
  formatTime,
  type GroupConfirmation,
  type Locale,
} from "@/shared";
import { Celebration, datePart } from "./success";

/** The whole group's confirmation: the time, then each person's visit. */
export function GroupSuccess({ group }: { readonly group: GroupConfirmation }) {
  const t = useTranslations();
  const locale = useLocale() as Locale; // the layout allows only known locales
  const [first] = group.guests;
  const firstName = first?.guestName.trim().split(/\s+/)[0] ?? "";
  const total = group.guests.reduce((sum, guest) => sum + guest.price, 0);

  return (
    <div className="mt-10 pb-20 text-center">
      <Celebration
        title={t("group.confirmedTitle")}
        subtitle={t("group.seeYou", { name: firstName })}
      />

      <div
        className="animate-rise mt-8 overflow-hidden rounded-3xl bg-white text-start shadow-md"
        style={{ animationDelay: "150ms" }}
      >
        <div className="flex items-center gap-5 bg-blush p-5">
          <div className="w-20 shrink-0 overflow-hidden rounded-2xl bg-white text-center shadow-sm">
            <p className="bg-rose-dark py-1 text-xs font-semibold tracking-wide text-white uppercase">
              {datePart(group.start, locale, { month: "short" })}
            </p>
            <p className="font-display py-1 text-3xl text-rose-deep">
              {datePart(group.start, locale, { day: "numeric" })}
            </p>
          </div>
          <div className="min-w-0">
            <p className="font-semibold">
              {datePart(group.start, locale, {
                weekday: "long",
                day: "numeric",
                month: "long",
              })}
            </p>
            <p className="font-display text-2xl text-rose-dark">
              <bdi dir="ltr">{formatTime(group.start, locale)}</bdi>
            </p>
            <p className="text-sm text-ink-soft">
              {t("group.people", { count: group.guests.length })}
            </p>
          </div>
        </div>

        <ul className="grid gap-4 p-5">
          {group.guests.map((guest, index) => (
            <li
              // Guests may share a name, so the position keeps keys unique.
              // biome-ignore lint/suspicious/noArrayIndexKey: the list never changes
              key={index}
              className="flex items-start gap-3"
            >
              <span
                aria-hidden="true"
                className="font-display flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-blush text-xl text-rose-deep"
              >
                {guest.guestName.charAt(0)}
              </span>
              <div className="min-w-0 flex-1">
                <p className="font-semibold">
                  <bdi>{guest.guestName}</bdi>
                </p>
                <p className="text-sm text-ink-soft">
                  <bdi>
                    {guest.serviceName} · {guest.staffName}
                  </bdi>
                </p>
              </div>
              <span className="font-display shrink-0 text-lg text-rose-dark">
                <bdi>{formatPrice(guest.price, locale)}</bdi>
              </span>
            </li>
          ))}
          <li className="flex items-end justify-between gap-3 border-t border-dashed border-sand pt-4">
            <span className="text-xs font-semibold tracking-wide text-ink-soft uppercase">
              {t("booking.total")}
            </span>
            <span className="font-display text-3xl text-rose-dark">
              <bdi>{formatPrice(total, locale)}</bdi>
            </span>
          </li>
        </ul>
      </div>

      <p className="animate-rise mt-5 flex items-start justify-center gap-2 text-sm text-ink-soft">
        <span aria-hidden="true">✉</span>
        {t("booking.emailNote")}
      </p>

      <Link href="/" className={buttonStyles("outline", "mt-6 w-full")}>
        {t("notFound.home")}
      </Link>
    </div>
  );
}
