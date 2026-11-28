import {
  type CustomerDetails,
  customerEmail,
  ownerEmail,
} from "../emails/booking-emails";
import type { Mail, Mailer } from "../emails/mailer";
import type { BookingConfirmation } from "../shared/booking";
import { logger } from "../utils/logger";

/** Emails the customer and owner. Never rejects: the booking is already saved. */
export async function sendBookingEmails(
  mailer: Mailer | null,
  ownerAddress: string | undefined,
  booking: BookingConfirmation,
  customer: CustomerDetails,
): Promise<void> {
  if (!mailer) return;

  const mails: Mail[] = [
    { to: customer.email, ...customerEmail(booking, customer) },
  ];
  if (ownerAddress) {
    mails.push({ to: ownerAddress, ...ownerEmail(booking, customer) });
  }

  const results = await Promise.allSettled(mails.map((mail) => mailer(mail)));
  for (const result of results) {
    if (result.status === "rejected") {
      // Codes only: full mail errors can contain email addresses.
      const { code, responseCode } = Object(result.reason);
      logger.error({ code, responseCode }, "Booking email failed");
    }
  }
}
