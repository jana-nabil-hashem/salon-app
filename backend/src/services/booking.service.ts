import type { Types } from "mongoose";
import type { Env } from "../config/env";
import { checkAnswers } from "../content/form.service";
import type { CustomerDetails, EmailLinks } from "../emails/booking-emails";
import type { Mailer } from "../emails/mailer";
import { AdminModel } from "../models/admin.model";
import { type BookingDocument, BookingModel } from "../models/booking.model";
import { localize } from "../models/common";
import { servicePrice } from "../models/service.model";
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
import { ANY_STAFF, type BookingInput } from "../validators/booking.validator";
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

  /** Ids of the active stylists who offer a service. */
  const serviceStaffIds = async (serviceId: string) =>
    (await findServiceStaff(serviceId, "en")).map((member) => member.id);

  /** Free starts; with "any", the times when at least one stylist is free. */
  const freeStarts = async (query: SlotQuery): Promise<number[]> => {
    if (query.staffId !== ANY_STAFF) {
      return (await findAvailability(query)).starts;
    }
    const ids = await serviceStaffIds(query.serviceId);
    if (!ids.length) throw new AppError("invalid_choice", 422);
    const each = await Promise.all(
      ids.map((staffId) => findAvailability({ ...query, staffId })),
    );
    return [...new Set(each.flatMap((found) => found.starts))].sort(
      (a, b) => a - b,
    );
  };

  const slots = async (query: SlotQuery): Promise<Slot[]> =>
    (await freeStarts(query)).map((start) => ({
      start: new Date(start).toISOString(),
    }));

  /**
   * The stylists to try for a booking. With "any": those free at that time,
   * least busy that day first, so work is shared fairly.
   */
  const candidates = async (input: BookingInput, start: number) => {
    const date = toSalonDay(new Date(start));
    const ids =
      input.staffId === ANY_STAFF
        ? await serviceStaffIds(input.serviceId)
        : [input.staffId];
    const found = await Promise.all(
      ids.map((staffId) =>
        findAvailability({ serviceId: input.serviceId, staffId, date }),
      ),
    );
    const free = found.filter((option) => option.starts.includes(start));
    if (free.length < 2) return free;
    const loads = await Promise.all(
      free.map((option) =>
        BookingModel.countDocuments({
          staff: option.staff._id,
          status: { $ne: "cancelled" },
          start: { $gte: new Date(start - 12 * 3_600_000) },
          end: { $lte: new Date(start + 12 * 3_600_000) },
        }),
      ),
    );
    return free
      .map((option, index) => ({ option, load: loads[index] ?? 0 }))
      .sort((a, b) => a.load - b.load)
      .map(({ option }) => option);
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
    const options = await candidates(input, start);
    if (!options.length) throw new AppError("slot_unavailable", 409);
    const answers = await checkAnswers("booking", input.answers);
    const { name, phone, email, locale } = input;

    // With "any", if two people take the same stylist at once, try the next.
    for (const [index, found] of options.entries()) {
      const { service } = found;
      const confirmation: BookingConfirmation = {
        serviceName: localize(service.name, locale),
        staffName: localize(found.staff.name, locale),
        start: new Date(start).toISOString(),
        durationMinutes: service.durationMinutes,
        price: servicePrice(service).price,
      };
      const { token, hash } = newManageToken();
      let id: string;
      try {
        // The transaction has the final say if two people pick one time.
        id = await insertBooking({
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
            price: servicePrice(service).price,
            durationMinutes: service.durationMinutes,
          },
        });
      } catch (error) {
        const last = index === options.length - 1;
        if (!last && error instanceof AppError && error.statusCode === 409)
          continue;
        throw error;
      }
      void notify(id, found.staff._id, confirmation, input, { answers, token });
      return confirmation;
    }
    throw new AppError("slot_unavailable", 409);
  };

  return { staff, slots, book, resend, requestReview, notify };
}

export type BookingService = ReturnType<typeof createBookingService>;
