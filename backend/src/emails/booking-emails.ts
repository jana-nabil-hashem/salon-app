import type { BookingConfirmation, GroupConfirmation } from "../shared/booking";
import { CHANGE_NOTICE_HOURS, type Locale } from "../shared/constants";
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
  /** The customer's own "manage my booking" page. */
  readonly manage?: string;
  /** "Book again", with the same service already chosen. */
  readonly bookAgain?: string;
}

/** What happened to a booking: new, cancelled or moved by the customer. */
export type BookingEvent = "new" | "cancelled" | "moved";

/** The salon's name and color preset, from its settings. */
export interface Brand {
  readonly name: Readonly<Record<Locale, string>>;
  readonly theme?: string;
}

export const DEFAULT_BRAND: Brand = {
  name: { en: "Salon Jana", ar: "صالون جنى" },
};

const LABELS: Record<
  Locale,
  readonly [string, string, string, string, string]
> = {
  en: ["Service", "Stylist", "Date", "Time", "Price"],
  ar: ["الخدمة", "المصففة", "التاريخ", "الوقت", "السعر"],
};

const COPY = {
  en: {
    confirmed: {
      subject: (salon: string) => `Your booking at ${salon} is confirmed`,
      heading: "Your booking is confirmed",
      intro: (name: string) =>
        `Hi ${name}, thank you for booking with us. Here are your appointment details.`,
    },
    moved: {
      subject: (salon: string) => `Your booking at ${salon} was moved`,
      heading: "Your new time is confirmed",
      intro: (name: string) =>
        `Hi ${name}, your appointment was moved. Here are the new details.`,
    },
    cancelled: {
      subject: (salon: string) => `Your booking at ${salon} was cancelled`,
      heading: "Your booking was cancelled",
      intro: (name: string) =>
        `Hi ${name}, your appointment below was cancelled. We hope to see you another time.`,
    },
    review: {
      subject: (salon: string) => `How was your visit to ${salon}?`,
      heading: "How was your visit?",
      intro: (name: string) =>
        `Hi ${name}, thank you for visiting us. It takes one minute to tell us how it went, and it helps us a lot.`,
    },
    missed: {
      subject: (salon: string) => `You missed your appointment at ${salon}`,
      heading: "We missed you",
      intro: (name: string) =>
        `Hi ${name}, we were expecting you for the appointment below, but you could not make it. No problem: book a new time whenever it suits you.`,
    },
    reminder: {
      subject: (salon: string) => `Reminder: your appointment at ${salon}`,
      heading: "See you soon",
      intro: (name: string) =>
        `Hi ${name}, this is a reminder of your appointment below. If you cannot come, please cancel or change it with the link in your confirmation email, so someone else can take the time.`,
    },
    preview: (date: string, time: string) => `${date} at ${time}.`,
    greeting: (name: string) => `Hi ${name},`,
    manage: "Manage my booking",
    bookAgain: "Book again",
    leaveReview: "Leave a review",
    footer: `You can cancel or change your booking up to ${CHANGE_NOTICE_HOURS} hours before it. After that, please call us.`,
    plainFooter: "Thank you for choosing us.",
    signOff: "See you soon,",
  },
  ar: {
    confirmed: {
      subject: (salon: string) => `تم تأكيد حجزك في ${salon}`,
      heading: "تم تأكيد حجزك",
      intro: (name: string) =>
        `مرحباً ${name}، شكراً لحجزك عندنا. هذه تفاصيل موعدك.`,
    },
    moved: {
      subject: (salon: string) => `تم تغيير موعدك في ${salon}`,
      heading: "تم تأكيد موعدك الجديد",
      intro: (name: string) =>
        `مرحباً ${name}، تم تغيير موعدك. هذه التفاصيل الجديدة.`,
    },
    cancelled: {
      subject: (salon: string) => `تم إلغاء حجزك في ${salon}`,
      heading: "تم إلغاء حجزك",
      intro: (name: string) =>
        `مرحباً ${name}، تم إلغاء الموعد التالي. نتمنى أن نراكِ في وقت آخر.`,
    },
    review: {
      subject: (salon: string) => `كيف كانت زيارتك إلى ${salon}؟`,
      heading: "كيف كانت زيارتك؟",
      intro: (name: string) =>
        `مرحباً ${name}، شكراً لزيارتك. أخبرينا برأيك في دقيقة واحدة، فهذا يساعدنا كثيراً.`,
    },
    missed: {
      subject: (salon: string) => `فاتك موعدك في ${salon}`,
      heading: "افتقدناكِ",
      intro: (name: string) =>
        `مرحباً ${name}، كنا بانتظارك في الموعد التالي لكنك لم تتمكني من الحضور. لا مشكلة، احجزي موعداً جديداً في الوقت الذي يناسبك.`,
    },
    reminder: {
      subject: (salon: string) => `تذكير بموعدك في ${salon}`,
      heading: "نراكِ قريباً",
      intro: (name: string) =>
        `مرحباً ${name}، نذكّرك بموعدك التالي. إذا لم تتمكني من الحضور، يرجى إلغاؤه أو تغييره من الرابط في رسالة التأكيد، ليتمكن غيرك من حجز الوقت.`,
    },
    preview: (date: string, time: string) => `${date} الساعة ${time}.`,
    greeting: (name: string) => `مرحباً ${name}،`,
    manage: "إدارة حجزي",
    bookAgain: "احجزي من جديد",
    leaveReview: "اكتبي رأيك",
    footer: `يمكنك إلغاء الحجز أو تغييره حتى ${CHANGE_NOTICE_HOURS} ساعات قبل الموعد. بعد ذلك، يرجى الاتصال بنا.`,
    plainFooter: "شكراً لاختيارك لنا.",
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

const asText = (rows: readonly (readonly [string, string])[]): string =>
  rows.map(([label, value]) => `${label}: ${value}`).join("\n");

/** Emails to the customer: confirmed, moved, cancelled, a reminder, a review request or a missed visit. */
export type CustomerEmailKind =
  | "confirmed"
  | "moved"
  | "cancelled"
  | "review"
  | "missed"
  | "reminder";

/** An email to the customer, in the language they booked in. */
export function customerEmail(
  booking: BookingConfirmation,
  customer: CustomerDetails,
  links: EmailLinks = {},
  kind: CustomerEmailKind = "confirmed",
  brand: Brand = DEFAULT_BRAND,
): EmailContent {
  const { locale, name } = customer;
  const salon = brand.name[locale];
  const copy = COPY[locale];
  const words = copy[kind];
  const rows = detailRows(booking, locale);
  const active =
    kind === "confirmed" || kind === "moved" || kind === "reminder";

  const button =
    kind === "review" && links.manage
      ? { label: copy.leaveReview, url: links.manage }
      : active && links.manage
        ? { label: copy.manage, url: links.manage }
        : links.bookAgain
          ? { label: copy.bookAgain, url: links.bookAgain }
          : links.website
            ? { label: copy.bookAgain, url: `${links.website}/${locale}/book` }
            : undefined;

  return {
    subject: words.subject(salon),
    text: `${copy.greeting(name)}\n\n${words.heading}.\n\n${asText(rows)}${button ? `\n\n${button.label}: ${button.url}` : ""}\n\n${copy.signOff}\n${salon}`,
    html: renderEmail({
      locale,
      salon,
      theme: brand.theme,
      preview: copy.preview(
        formatDate(booking.start, locale),
        formatTime(booking.start, locale),
      ),
      heading: words.heading,
      intro: words.intro(name),
      rows,
      button,
      footer: active ? copy.footer : copy.plainFooter,
    }),
  };
}

const GROUP_COPY = {
  en: {
    subject: (salon: string) => `Your group booking at ${salon} is confirmed`,
    heading: "Your group booking is confirmed",
    intro: (name: string, count: number) =>
      `Hi ${name}, thank you for booking for ${count} people. Everyone starts at the same time, each with her own stylist.`,
    total: "Total",
    footer: `You can cancel or change your own booking up to ${CHANGE_NOTICE_HOURS} hours before it. To change a guest's, please call us.`,
  },
  ar: {
    subject: (salon: string) => `تم تأكيد حجز المجموعة في ${salon}`,
    heading: "تم تأكيد حجز المجموعة",
    intro: (name: string, count: number) =>
      `مرحباً ${name}، شكراً لحجزك لـ${count} أشخاص. ستبدأن جميعاً في الوقت نفسه، كل واحدة مع مصففتها.`,
    total: "المجموع",
    footer: `يمكنك إلغاء حجزك أو تغييره حتى ${CHANGE_NOTICE_HOURS} ساعات قبل الموعد. لتغيير حجز إحدى الضيفات، يرجى الاتصال بنا.`,
  },
} as const;

/** One confirmation for a whole group: each guest, then the time and total. */
export function groupEmail(
  group: GroupConfirmation,
  customer: CustomerDetails,
  links: EmailLinks = {},
  brand: Brand = DEFAULT_BRAND,
): EmailContent {
  const { locale, name } = customer;
  const salon = brand.name[locale];
  const words = GROUP_COPY[locale];
  const copy = COPY[locale];
  const [, , dateLabel = "", timeLabel = ""] = LABELS[locale];
  const total = group.guests.reduce((sum, guest) => sum + guest.price, 0);
  const rows: [string, string][] = [
    ...group.guests.map((guest): [string, string] => [
      guest.guestName,
      `${guest.serviceName} · ${guest.staffName}`,
    ]),
    [dateLabel, formatDate(group.start, locale)],
    [timeLabel, formatTime(group.start, locale)],
    [words.total, formatPrice(total, locale)],
  ];
  const button = links.manage
    ? { label: copy.manage, url: links.manage }
    : undefined;
  const intro = words.intro(name, group.guests.length);

  return {
    subject: words.subject(salon),
    text: `${copy.greeting(name)}\n\n${words.heading}.\n\n${asText(rows)}${button ? `\n\n${button.label}: ${button.url}` : ""}\n\n${copy.signOff}\n${salon}`,
    html: renderEmail({
      locale,
      salon,
      theme: brand.theme,
      preview: copy.preview(
        formatDate(group.start, locale),
        formatTime(group.start, locale),
      ),
      heading: words.heading,
      intro,
      rows,
      button,
      footer: words.footer,
    }),
  };
}

const STAFF_WORDS: Record<
  BookingEvent,
  { subject: string; heading: string; intro: string }
> = {
  new: { subject: "New booking", heading: "New booking", intro: "just booked" },
  cancelled: {
    subject: "Booking cancelled",
    heading: "A booking was cancelled",
    intro: "cancelled",
  },
  moved: {
    subject: "Booking moved",
    heading: "A booking was moved",
    intro: "moved to a new time",
  },
};

export interface StaffNoticeOptions {
  readonly links?: EmailLinks;
  readonly answers?: readonly (readonly [string, string])[];
  /** The booked stylist's first name, when the notice is for her. */
  readonly stylist?: string;
  readonly event?: BookingEvent;
  readonly brand?: Brand;
}

/** A notice for the salon owner, or for the stylist booked. */
export function ownerEmail(
  booking: BookingConfirmation,
  customer: CustomerDetails,
  options: StaffNoticeOptions = {},
): EmailContent {
  const {
    links = {},
    answers = [],
    stylist,
    event = "new",
    brand = DEFAULT_BRAND,
  } = options;
  const { name, phone, email } = customer;
  const words = STAFF_WORDS[event];
  const rows = detailRows(booking, "en");
  const contact: [string, string][] = [
    ["Customer", name],
    ["Phone", phone],
    ["Email", email],
  ];
  const what =
    event === "new"
      ? `${name} just booked ${booking.serviceName}${stylist ? " with you" : ""}.`
      : `${name} ${words.intro} ${stylist ? "her" : "the"} ${booking.serviceName} appointment.`;

  return {
    subject:
      event === "new" && stylist
        ? `New booking with you: ${name}`
        : `${words.subject}: ${name}`,
    text: `${words.heading}\n\nName: ${name}\nPhone: ${phone}\nEmail: ${email}\n\n${asText(rows)}${answers.map(([l, v]) => `\n${l}: ${v}`).join("")}`,
    html: renderEmail({
      locale: "en",
      salon: brand.name.en,
      theme: brand.theme,
      preview: what,
      heading:
        event === "new" && stylist ? "You have a new booking" : words.heading,
      intro: stylist ? `Hi ${stylist}, ${what}` : what,
      rows: [...contact, ...rows, ...answers],
      button: links.dashboard
        ? {
            label: stylist ? "Open my calendar" : "Open the calendar",
            url: `${links.dashboard}/calendar`,
          }
        : undefined,
      footer: `Sent by your ${brand.name.en} website.`,
    }),
  };
}
