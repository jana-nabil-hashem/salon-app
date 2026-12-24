import { useState } from "react";
import { askConfirm, type ConfirmOptions } from "@/components/ui/confirm";
import { Icon } from "@/components/ui/icons";
import { CARD, ErrorNote, OUTLINE, PRIMARY, QUIET } from "@/components/ui/kit";
import { Badge } from "@/components/ui/list-kit";
import { formatDateTime, formatSalonTime } from "@/lib/format";
import { useAdminList } from "@/services/resource";
import { formatPrice } from "@/shared";
import {
  type Booking,
  bookingSchema,
  STATUS_LABELS,
  useChangeStatus,
  useResendEmail,
} from "./booking-api";

const EMAIL_LABELS = {
  pending: "Email not confirmed yet",
  sent: "Email sent",
  failed: "Email failed",
  off: "Email was off",
} as const;

export const STATUS_TONES = {
  confirmed: "good",
  completed: "neutral",
  cancelled: "muted",
  no_show: "muted",
} as const;

/** The other people booked together with this booking. */
function GroupMembers({ booking }: { readonly booking: Booking }) {
  const group = booking.group ?? "";
  const list = useAdminList("bookings", bookingSchema, { group });
  const others = (list.data?.data ?? []).filter(
    (other) => other._id !== booking._id,
  );

  return (
    <section className="rounded-lg bg-cream p-3 text-sm">
      <h3 className="font-semibold">
        Booked together · {booking.groupSize ?? others.length + 1} people
      </h3>
      {list.isPending && <p className="text-ink-soft">Loading…</p>}
      {list.isError && <ErrorNote error={list.error} />}
      <ul className="mt-1 grid gap-1">
        {others.map((other) => (
          <li key={other._id} className="flex flex-wrap justify-between gap-2">
            <span>
              {other.customer.name} · {other.snapshot.serviceName} ·{" "}
              {other.snapshot.staffName}
            </span>
            <span className="text-ink-soft">{STATUS_LABELS[other.status]}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

/**
 * The number for a wa.me link: digits only, with the country code. A number
 * saved without one is taken as Lebanese, without its leading 0.
 */
export function whatsAppNumber(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (phone.trim().startsWith("+")) return digits;
  if (digits.startsWith("00")) return digits.slice(2);
  return `961${digits.replace(/^0+/, "")}`;
}

/** Opens WhatsApp with a first line about the booking, in her language. */
function whatsAppLink(booking: Booking): string {
  const { customer, snapshot } = booking;
  const when = formatDateTime(booking.start);
  const text =
    customer.locale === "ar"
      ? `مرحبا ${customer.name}، بخصوص حجزك (${snapshot.serviceName}) يوم ${when}.`
      : `Hello ${customer.name}, about your ${snapshot.serviceName} booking on ${when}.`;
  return `https://wa.me/${whatsAppNumber(customer.phone)}?text=${encodeURIComponent(text)}`;
}

/** A booking's details and the actions allowed for its status. */
export function BookingDetails({ booking }: { readonly booking: Booking }) {
  const change = useChangeStatus();
  const resend = useResendEmail();
  const { customer, snapshot, status } = booking;
  const started = Date.parse(booking.start) <= Date.now();
  const busy = change.isPending || resend.isPending;

  const apply = async (
    next: "cancelled" | "completed" | "no_show",
    question: ConfirmOptions,
  ) => {
    if (await askConfirm(question))
      change.mutate({ id: booking._id, status: next });
  };

  return (
    <div className="grid gap-4">
      {booking.group && <GroupMembers booking={booking} />}
      <div className="flex flex-wrap gap-2">
        <a
          href={whatsAppLink(booking)}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-11 items-center gap-2 rounded-full bg-[#075E54] px-5 text-sm font-semibold text-white transition hover:bg-[#054a42]"
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            className="size-5"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M3.5 20.5 5 16a8.5 8.5 0 1 1 3.2 3.2Z" />
            <path d="M9 9.2c0 2.8 2.4 5.6 5.6 5.8l1.2-1.3-1.8-1-1 .8a4.7 4.7 0 0 1-2.4-2.4l.8-1-1-1.8Z" />
          </svg>
          WhatsApp
          <span className="sr-only">(opens in a new tab)</span>
        </a>
        <a href={`tel:${customer.phone}`} className={`${QUIET} gap-2`}>
          <Icon name="phone" size={16} />
          Call
        </a>
      </div>
      <dl className="grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
        {[
          [
            "Phone",
            <a key="p" className="underline" href={`tel:${customer.phone}`}>
              {customer.phone}
            </a>,
          ],
          [
            "Email",
            <a
              key="e"
              className="break-all underline"
              href={`mailto:${customer.email}`}
            >
              {customer.email}
            </a>,
          ],
          ["Price", formatPrice(snapshot.price, "en")],
          ["Language", customer.locale === "ar" ? "Arabic" : "English"],
          ["Email status", EMAIL_LABELS[booking.emailStatus]],
          ...booking.answers.map(
            (answer) => [answer.label, answer.value] as const,
          ),
        ].map(([label, value]) => (
          <div key={String(label)}>
            <dt className="text-ink-soft">{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      {status === "confirmed" && (
        <div className="flex flex-wrap gap-2">
          {started ? (
            <>
              <button
                type="button"
                className={PRIMARY}
                disabled={busy}
                onClick={() =>
                  apply("completed", {
                    title: "Mark this booking as completed?",
                    confirmLabel: "Completed",
                  })
                }
              >
                Completed
              </button>
              <button
                type="button"
                className={OUTLINE}
                disabled={busy}
                onClick={() =>
                  apply("no_show", {
                    title: "Mark the customer as a no-show?",
                    message: "She gets an email with a link to book again.",
                    confirmLabel: "No-show",
                    danger: true,
                  })
                }
              >
                No-show
              </button>
            </>
          ) : (
            <button
              type="button"
              className={QUIET}
              disabled={busy}
              onClick={() => resend.mutate(booking._id)}
            >
              Send emails again
            </button>
          )}
          <button
            type="button"
            className={OUTLINE}
            disabled={busy}
            onClick={() =>
              apply("cancelled", {
                title: "Cancel this booking and free the time?",
                message: "The customer is NOT emailed. Contact them yourself.",
                confirmLabel: "Cancel booking",
                cancelLabel: "Keep booking",
                danger: true,
              })
            }
          >
            Cancel booking
          </button>
        </div>
      )}
      <output className="text-sm">
        {resend.isSuccess && "Email attempt finished. Check the email status."}
      </output>
      {(change.isError || resend.isError) && (
        <ErrorNote error={change.error ?? resend.error} />
      )}
    </div>
  );
}

/** One booking in a list; opens to show its details. */
export function BookingCard({ booking }: { readonly booking: Booking }) {
  const [open, setOpen] = useState(false);
  const { customer, snapshot, status } = booking;

  return (
    <li
      className={`${CARD} transition hover:shadow-md ${open ? "ring-2 ring-blush" : ""}`}
    >
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className="group flex min-h-11 w-full items-center gap-3 text-start"
      >
        <span className="flex min-w-0 flex-1 flex-wrap items-center justify-between gap-2">
          <span className="min-w-0">
            <span className="block font-semibold">
              {formatDateTime(booking.start)}–{formatSalonTime(booking.end)}
            </span>
            <span className="text-sm text-ink-soft">
              {customer.name} · {snapshot.serviceName} · {snapshot.staffName}
            </span>
          </span>
          <span className="flex flex-wrap gap-1.5">
            {booking.group && (
              <Badge>{`Group · ${booking.groupSize ?? 2} people`}</Badge>
            )}
            <Badge tone={STATUS_TONES[status]}>{STATUS_LABELS[status]}</Badge>
          </span>
        </span>
        <span
          aria-hidden="true"
          className={`flex size-9 shrink-0 items-center justify-center rounded-full transition ${
            open
              ? "bg-rose-dark text-white"
              : "bg-sand text-rose-dark group-hover:bg-blush"
          }`}
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            className={`size-5 transition-transform duration-200 ${open ? "rotate-180" : ""}`}
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="m6 9 6 6 6-6" />
          </svg>
        </span>
      </button>
      {open && (
        <div className="animate-rise mt-4 border-t border-sand pt-4">
          <BookingDetails booking={booking} />
        </div>
      )}
    </li>
  );
}
