import type { Types } from "mongoose";
import type { Env } from "../config/env";
import { checkAnswers } from "../content/form.service";
import type { CustomerDetails, EmailLinks } from "../emails/booking-emails";
import type { Mailer } from "../emails/mailer";
import { AdminModel } from "../models/admin.model";
import { type BookingDocument, BookingModel } from "../models/booking.model";
import { localize } from "../models/common";
import { insertBooking } from "../repositories/booking.repository";
import { findServiceStaff } from "../repositories/catalog.repository";
import type {
  BookingConfirmation,
  ServiceStaff,
  Slot,
} from "../shared/booking";
import type { Locale } from "../shared/constants";
import { toSalonDay } from "../shared/format";
import { AppError } from "../utils/app-error";
import { logger } from "../utils/logger";
import { newManageToken } from "../utils/manage-token";
import type { BookingInput } from "../validators/booking.validator";
import { findAvailability, type SlotQuery } from "./availability.service";
import {
  type BookingEmailOptions,
  sendBookingEmails,
  sendReviewRequest,
} from "./notification.service";

/** The confirmation of a saved booking, from its stored copy. */
export const savedConfirmation = (
  saved: Pick<BookingDocument, "snapshot" | "start">,
): BookingConfirmation => ({
  serviceName: saved.snapshot.serviceName,
  staffName: saved.snapshot.staffName,
  price: saved.snapshot.price,
  durationMinutes: saved.snapshot.durationMinutes,
  start: saved.start.toISOString(),
});

/** Creates the booking operations: stylists, free times and saving a booking. */
export function createBookingService(env: Env, mailer: Mailer | null) {
  const staff = (serviceId: string, locale: Locale): Promise<ServiceStaff> =>
    findServiceStaff(serviceId, locale);

  const slots = async (query: SlotQuery): Promise<Slot[]> => {
    const { starts } = await findAvailability(query);
    return starts.map((start) => ({ start: new Date(start).toISOString() }));
  };

  /** The links in the emails; `token` adds the customer's manage page. */
  const links = (locale: Locale, token?: string): EmailLinks => ({
    website: env.WEB_ORIGIN,
    dashboard: env.DASHBOARD_ORIGIN,
    ...(token && { manage: `${env.WEB_ORIGIN}/${locale}/booking/${token}` }),
  });

  /** Active stylist accounts linked to the booked stylist. */
  const stylistAccounts = (staffId: Types.ObjectId | string) =>
    AdminModel.find({ staff: staffId, isActive: true, isDeleted: false })
      .select("email firstName")
      .lean()
      .catch((error: unknown) => {
        logger.error({ err: error }, "Stylist accounts not loaded");
        return [];
      });

  /** Emails everyone about a booking event and records how it went. */
  const notify = async (
    id: string,
    staffId: Types.ObjectId | string,
    confirmation: BookingConfirmation,
    customer: CustomerDetails,
    options: BookingEmailOptions & { token?: string } = {},
  ) => {
    const emailStatus = await sendBookingEmails(
      mailer,
      env.OWNER_EMAIL,
      confirmation,
      customer,
      {
        ...options,
        links: links(customer.locale, options.token),
        stylists: await stylistAccounts(staffId),
      },
    );
    await BookingModel.updateOne({ _id: id }, { emailStatus }).catch(
      (error: unknown) =>
        logger.error({ err: error }, "Email status not saved"),
    );
  };

  /**
   * Sends the emails of a saved booking again, with a new manage link
   * (only a hash of the old one was kept).
   */
  const resend = async (id: string): Promise<void> => {
    const saved = await BookingModel.findById(id).lean();
    if (!saved || saved.status !== "confirmed") {
      throw new AppError("Only a confirmed booking can be emailed", 409);
    }
    const { token, hash } = newManageToken();
    await BookingModel.updateOne({ _id: id }, { manageTokenHash: hash });
    await notify(id, saved.staff, savedConfirmation(saved), saved.customer, {
      answers: saved.answers,
      token,
    });
  };

  /** After a visit: asks the customer for a review, once. */
  const requestReview = async (id: string): Promise<void> => {
    const { token, hash } = newManageToken();
    const saved = await BookingModel.findOneAndUpdate(
      { _id: id, status: "completed", reviewRequestedAt: null },
      { manageTokenHash: hash, reviewRequestedAt: new Date() },
      { new: true },
    ).lean();
    if (!saved) return;
    await sendReviewRequest(
      mailer,
      savedConfirmation(saved),
      saved.customer,
      links(saved.customer.locale, token),
    );
  };

  /** Re-checks the choice, saves it, then emails without delaying the reply. */
  const book = async (input: BookingInput): Promise<BookingConfirmation> => {
    const start = Date.parse(input.start);
    const found = await findAvailability({
      serviceId: input.serviceId,
      staffId: input.staffId,
      date: toSalonDay(new Date(start)),
    });
    if (!found.starts.includes(start)) {
      throw new AppError("slot_unavailable", 409);
    }

    const { service } = found;
    const answers = await checkAnswers("booking", input.answers);
    const { name, phone, email, locale } = input;
    const confirmation: BookingConfirmation = {
      serviceName: localize(service.name, locale),
      staffName: localize(found.staff.name, locale),
      start: new Date(start).toISOString(),
      durationMinutes: service.durationMinutes,
      price: service.price,
    };
    const { token, hash } = newManageToken();

    // The transaction has the final say if two people pick one time.
    const id = await insertBooking({
      answers,
      service: service._id,
      staff: found.staff._id,
      start: new Date(start),
      end: new Date(start + service.durationMinutes * 60_000),
      customer: { name, phone, email, locale },
      manageTokenHash: hash,
      snapshot: {
        serviceName: localize(service.name, "en"),
        staffName: localize(found.staff.name, "en"),
        price: service.price,
        durationMinutes: service.durationMinutes,
      },
    });

    void notify(id, found.staff._id, confirmation, input, { answers, token });
    return confirmation;
  };

  return { staff, slots, book, resend, requestReview, notify };
}

export type BookingService = ReturnType<typeof createBookingService>;
