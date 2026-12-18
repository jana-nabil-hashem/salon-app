import {
  type BookingEvent,
  type Brand,
  type CustomerDetails,
  customerEmail,
  DEFAULT_BRAND,
  type EmailLinks,
  groupEmail,
  ownerEmail,
} from "../emails/booking-emails";
import type { Mail, Mailer } from "../emails/mailer";
import type { Answer } from "../models/form.model";
import { SettingsModel } from "../models/settings.model";
import type { BookingConfirmation, GroupConfirmation } from "../shared/booking";
import { logger } from "../utils/logger";

export type EmailStatus = "sent" | "failed" | "off";

const answerLines = (answers: readonly Answer[]): string =>
  answers.map((a) => `\n${a.label}: ${a.value}`).join("");

/** The salon's name and colors from its settings, or the default. */
export async function loadBrand(): Promise<Brand> {
  try {
    const settings = await SettingsModel.findOne({ key: "salon" })
      .select("salonName theme")
      .lean();
    const en = settings?.salonName?.en?.trim() || DEFAULT_BRAND.name.en;
    // A salon with only an English name keeps it in Arabic emails too.
    const ar =
      settings?.salonName?.ar?.trim() ||
      (settings?.salonName?.en ? en : DEFAULT_BRAND.name.ar);
    return { name: { en, ar }, theme: settings?.theme };
  } catch {
    return DEFAULT_BRAND;
  }
}

/** Sends every mail and reports the outcome. Never rejects. */
async function deliver(
  mailer: Mailer | null,
  mails: Mail[],
): Promise<EmailStatus> {
  if (!mailer || !mails.length) return "off";
  const results = await Promise.allSettled(mails.map((mail) => mailer(mail)));
  let status: EmailStatus = "sent";
  for (const result of results) {
    if (result.status === "rejected") {
      // Codes only: full mail errors can contain email addresses.
      const { code, responseCode } = Object(result.reason);
      logger.error({ code, responseCode }, "Email failed");
      status = "failed";
    }
  }
  return status;
}

/** A stylist account to tell about her own bookings. */
export interface StylistRecipient {
  readonly email: string;
  readonly firstName: string;
}

export interface BookingEmailOptions {
  readonly answers?: readonly Answer[];
  readonly links?: EmailLinks;
  readonly stylists?: readonly StylistRecipient[];
  readonly event?: BookingEvent;
  /** False for a group: the customer gets one email for everyone instead. */
  readonly customerEmail?: boolean;
}

const CUSTOMER_KIND = {
  new: "confirmed",
  moved: "moved",
  cancelled: "cancelled",
} as const;

/** Emails the customer, the owner and the stylist about a booking event. */
export async function sendBookingEmails(
  mailer: Mailer | null,
  ownerAddress: string | undefined,
  booking: BookingConfirmation,
  customer: CustomerDetails,
  options: BookingEmailOptions = {},
): Promise<EmailStatus> {
  const { links = {}, stylists = [], event = "new" } = options;
  if (!mailer) return "off";
  const brand = await loadBrand();
  const answers = (options.answers ?? []).map(
    (a) => [a.label, a.value] as const,
  );
  const mails: Mail[] =
    options.customerEmail === false
      ? []
      : [
          {
            to: customer.email,
            fromName: brand.name[customer.locale],
            ...customerEmail(
              booking,
              customer,
              links,
              CUSTOMER_KIND[event],
              brand,
            ),
          },
        ];
  if (ownerAddress) {
    mails.push({
      to: ownerAddress,
      fromName: brand.name.en,
      ...ownerEmail(booking, customer, { links, answers, event, brand }),
    });
  }
  for (const stylist of stylists) {
    // The owner already has the notice when she is also the stylist.
    if (stylist.email === ownerAddress?.toLowerCase()) continue;
    mails.push({
      to: stylist.email,
      fromName: brand.name.en,
      ...ownerEmail(booking, customer, {
        links,
        answers,
        event,
        brand,
        stylist: stylist.firstName,
      }),
    });
  }
  return deliver(mailer, mails);
}

/** The customer's one confirmation for a whole group. */
export async function sendGroupConfirmation(
  mailer: Mailer | null,
  group: GroupConfirmation,
  customer: CustomerDetails,
  links: EmailLinks,
): Promise<EmailStatus> {
  if (!mailer) return "off";
  const brand = await loadBrand();
  return deliver(mailer, [
    {
      to: customer.email,
      fromName: brand.name[customer.locale],
      ...groupEmail(group, customer, links, brand),
    },
  ]);
}

/** One email to the customer: a reminder, a review request or "you missed it". */
export async function sendCustomerNotice(
  mailer: Mailer | null,
  booking: BookingConfirmation,
  customer: CustomerDetails,
  links: EmailLinks,
  kind: "reminder" | "review" | "missed",
): Promise<EmailStatus> {
  if (!mailer) return "off";
  const brand = await loadBrand();
  return deliver(mailer, [
    {
      to: customer.email,
      fromName: brand.name[customer.locale],
      ...customerEmail(booking, customer, links, kind, brand),
    },
  ]);
}

/** Tells the owner about a new contact message. */
export function sendContactNotice(
  mailer: Mailer | null,
  ownerAddress: string | undefined,
  contact: {
    name: string;
    email: string;
    phone: string;
    message: string;
    answers: readonly Answer[];
  },
): Promise<EmailStatus> {
  const { name, email, phone, message, answers } = contact;
  const text = `Name: ${name}\nPhone: ${phone}\nEmail: ${email}\n\n${message}\n${answerLines(answers)}`;
  const mails = ownerAddress
    ? [{ to: ownerAddress, subject: `New message: ${name}`, text }]
    : [];
  return deliver(mailer, mails);
}
