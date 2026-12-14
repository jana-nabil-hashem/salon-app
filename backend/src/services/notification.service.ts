import {
  type CustomerDetails,
  customerEmail,
  type EmailLinks,
  ownerEmail,
} from "../emails/booking-emails";
import type { Mail, Mailer } from "../emails/mailer";
import type { Answer } from "../models/form.model";
import type { BookingConfirmation } from "../shared/booking";
import { logger } from "../utils/logger";

export type EmailStatus = "sent" | "failed" | "off";

const answerLines = (answers: readonly Answer[]): string =>
  answers.map((a) => `\n${a.label}: ${a.value}`).join("");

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

/** Emails the customer, the owner and the stylist about a saved booking. */
export function sendBookingEmails(
  mailer: Mailer | null,
  ownerAddress: string | undefined,
  booking: BookingConfirmation,
  customer: CustomerDetails,
  answers: readonly Answer[] = [],
  links: EmailLinks = {},
  stylists: readonly StylistRecipient[] = [],
): Promise<EmailStatus> {
  const mails: Mail[] = [
    { to: customer.email, ...customerEmail(booking, customer, links) },
  ];
  if (ownerAddress) {
    const extra = answers.map((a) => [a.label, a.value] as const);
    mails.push({
      to: ownerAddress,
      ...ownerEmail(booking, customer, links, extra),
    });
  }
  for (const stylist of stylists) {
    // The owner already has the notice when she is also the stylist.
    if (stylist.email === ownerAddress?.toLowerCase()) continue;
    const extra = answers.map((a) => [a.label, a.value] as const);
    mails.push({
      to: stylist.email,
      ...ownerEmail(booking, customer, links, extra, stylist.firstName),
    });
  }
  return deliver(mailer, mails);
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
