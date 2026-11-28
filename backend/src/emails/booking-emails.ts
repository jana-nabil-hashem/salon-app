import type { BookingConfirmation } from "../shared/booking";
import type { Locale } from "../shared/constants";
import { formatDate, formatPrice, formatTime } from "../shared/format";

export interface EmailContent {
  readonly subject: string;
  readonly text: string;
}

export interface CustomerDetails {
  readonly name: string;
  readonly phone: string;
  readonly email: string;
  readonly locale: Locale;
}

const SALON: Record<Locale, string> = { en: "Salon Jana", ar: "صالون جنى" };

const LABELS: Record<
  Locale,
  readonly [string, string, string, string, string]
> = {
  en: ["Service", "Stylist", "Date", "Time", "Price"],
  ar: ["الخدمة", "المصففة", "التاريخ", "الوقت", "السعر"],
};

function details(booking: BookingConfirmation, locale: Locale): string {
  const values = [
    booking.serviceName,
    booking.staffName,
    formatDate(booking.start, locale),
    formatTime(booking.start, locale),
    formatPrice(booking.price, locale),
  ];
  return LABELS[locale]
    .map((label, index) => `${label}: ${values[index]}`)
    .join("\n");
}

/** The confirmation sent to the customer, in the language they booked in. */
export function customerEmail(
  booking: BookingConfirmation,
  customer: CustomerDetails,
): EmailContent {
  const { locale, name } = customer;
  const salon = SALON[locale];
  const info = details(booking, locale);

  return locale === "ar"
    ? {
        subject: `تم تأكيد حجزك في ${salon}`,
        text: `مرحباً ${name}،\n\nتم تأكيد حجزك.\n\n${info}\n\nنراكِ قريباً،\n${salon}`,
      }
    : {
        subject: `Your booking at ${salon} is confirmed`,
        text: `Hi ${name},\n\nYour booking is confirmed.\n\n${info}\n\nSee you soon,\n${salon}`,
      };
}

/** The new-booking notice for the salon owner. */
export function ownerEmail(
  booking: BookingConfirmation,
  customer: CustomerDetails,
): EmailContent {
  const { name, phone, email } = customer;
  return {
    subject: `New booking: ${name}`,
    text: `New booking\n\nName: ${name}\nPhone: ${phone}\nEmail: ${email}\n\n${details(booking, "en")}`,
  };
}
