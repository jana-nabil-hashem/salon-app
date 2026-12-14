import type { BookingConfirmation } from "../shared/booking";
import type { Locale } from "../shared/constants";
import { formatDate, formatPrice, formatTime } from "../shared/format";
import { renderEmail } from "./email-layout";

export interface EmailContent {
  readonly subject: string;
  readonly text: string;
  /** The designed version; `text` stays for apps that show plain text. */
  readonly html?: string;
}

export interface CustomerDetails {
  readonly name: string;
  readonly phone: string;
  readonly email: string;
  readonly locale: Locale;
}

/** Where the buttons in the emails lead. */
export interface EmailLinks {
  readonly website?: string;
  readonly dashboard?: string;
}

const SALON: Record<Locale, string> = { en: "Salon Jana", ar: "صالون جنى" };

const LABELS: Record<
  Locale,
  readonly [string, string, string, string, string]
> = {
  en: ["Service", "Stylist", "Date", "Time", "Price"],
  ar: ["الخدمة", "المصففة", "التاريخ", "الوقت", "السعر"],
};

const COPY = {
  en: {
    subject: (salon: string) => `Your booking at ${salon} is confirmed`,
    preview: (date: string, time: string) => `See you on ${date} at ${time}.`,
    heading: "Your booking is confirmed",
    greeting: (name: string) => `Hi ${name},`,
    intro: (name: string) =>
      `Hi ${name}, thank you for booking with us. Here are your appointment details.`,
    button: "Visit our website",
    footer:
      "Need to change or cancel? Just reply to this email or give us a call.",
    signOff: "See you soon,",
  },
  ar: {
    subject: (salon: string) => `تم تأكيد حجزك في ${salon}`,
    preview: (date: string, time: string) => `نراكِ ${date} الساعة ${time}.`,
    heading: "تم تأكيد حجزك",
    greeting: (name: string) => `مرحباً ${name}،`,
    intro: (name: string) =>
      `مرحباً ${name}، شكراً لحجزك عندنا. هذه تفاصيل موعدك.`,
    button: "زوري موقعنا",
    footer: "تريدين تغيير الموعد أو إلغاءه؟ ردّي على هذا البريد أو اتصلي بنا.",
    signOff: "نراكِ قريباً،",
  },
} as const;

function detailRows(
  booking: BookingConfirmation,
  locale: Locale,
): [string, string][] {
  const values = [
    booking.serviceName,
    booking.staffName,
    formatDate(booking.start, locale),
    formatTime(booking.start, locale),
    formatPrice(booking.price, locale),
  ];
  return LABELS[locale].map((label, index) => [label, values[index] ?? ""]);
}

const asText = (rows: readonly [string, string][]): string =>
  rows.map(([label, value]) => `${label}: ${value}`).join("\n");

/** The confirmation sent to the customer, in the language they booked in. */
export function customerEmail(
  booking: BookingConfirmation,
  customer: CustomerDetails,
  links: EmailLinks = {},
): EmailContent {
  const { locale, name } = customer;
  const salon = SALON[locale];
  const copy = COPY[locale];
  const rows = detailRows(booking, locale);

  return {
    subject: copy.subject(salon),
    text: `${copy.greeting(name)}\n\n${copy.heading}.\n\n${asText(rows)}\n\n${copy.signOff}\n${salon}`,
    html: renderEmail({
      locale,
      salon,
      preview: copy.preview(
        formatDate(booking.start, locale),
        formatTime(booking.start, locale),
      ),
      heading: copy.heading,
      intro: copy.intro(name),
      rows,
      button: links.website
        ? { label: copy.button, url: `${links.website}/${locale}` }
        : undefined,
      footer: copy.footer,
    }),
  };
}

/**
 * The new-booking notice for the salon owner, or for the stylist booked
 * when `stylist` (her first name) is given.
 */
export function ownerEmail(
  booking: BookingConfirmation,
  customer: CustomerDetails,
  links: EmailLinks = {},
  answers: readonly (readonly [string, string])[] = [],
  stylist?: string,
): EmailContent {
  const { name, phone, email } = customer;
  const rows = detailRows(booking, "en");
  const contact: [string, string][] = [
    ["Customer", name],
    ["Phone", phone],
    ["Email", email],
  ];
  return {
    subject: stylist ? `New booking with you: ${name}` : `New booking: ${name}`,
    text: `New booking\n\nName: ${name}\nPhone: ${phone}\nEmail: ${email}\n\n${asText(rows)}${answers.map(([l, v]) => `\n${l}: ${v}`).join("")}`,
    html: renderEmail({
      locale: "en",
      salon: SALON.en,
      preview: `${name} booked ${booking.serviceName}.`,
      heading: stylist ? "You have a new booking" : "New booking",
      intro: stylist
        ? `Hi ${stylist}, ${name} just booked ${booking.serviceName} with you.`
        : `${name} just booked an appointment.`,
      rows: [...contact, ...rows, ...answers],
      button: links.dashboard
        ? {
            label: stylist ? "Open my calendar" : "Open the calendar",
            url: `${links.dashboard}/calendar`,
          }
        : undefined,
      footer: "Sent by your Salon Jana website.",
    }),
  };
}
