import type { Types } from "mongoose";
import type { Env } from "../config/env";
import { checkAnswers } from "../content/form.service";
import type { CustomerDetails } from "../emails/booking-emails";
import type { Mailer } from "../emails/mailer";
import { AdminModel } from "../models/admin.model";
import { BookingModel } from "../models/booking.model";
import { localize } from "../models/common";
import type { Answer } from "../models/form.model";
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
import type { BookingInput } from "../validators/booking.validator";
import { findAvailability, type SlotQuery } from "./availability.service";
import { sendBookingEmails } from "./notification.service";

/** Creates the booking operations: stylists, free times and saving a booking. */
export function createBookingService(env: Env, mailer: Mailer | null) {
  const staff = (serviceId: string, locale: Locale): Promise<ServiceStaff> =>
    findServiceStaff(serviceId, locale);

  const slots = async (query: SlotQuery): Promise<Slot[]> => {
    const { starts } = await findAvailability(query);
    return starts.map((start) => ({ start: new Date(start).toISOString() }));
  };

  const notify = async (
    id: string,
    staffId: Types.ObjectId | string,
    confirmation: BookingConfirmation,
    customer: CustomerDetails,
    answers: readonly Answer[],
  ) => {
    // Stylist accounts linked to the booked stylist get their own notice.
    const stylists = await AdminModel.find({
      staff: staffId,
      isActive: true,
      isDeleted: false,
    })
      .select("email firstName")
      .lean()
      .catch((error: unknown) => {
        logger.error({ err: error }, "Stylist accounts not loaded");
        return [];
      });
    const emailStatus = await sendBookingEmails(
      mailer,
      env.OWNER_EMAIL,
      confirmation,
      customer,
      answers,
      { website: env.WEB_ORIGIN, dashboard: env.DASHBOARD_ORIGIN },
      stylists,
    );
    await BookingModel.updateOne({ _id: id }, { emailStatus }).catch(
      (error: unknown) =>
        logger.error({ err: error }, "Email status not saved"),
    );
  };

  /** Sends the emails of a saved booking again. */
  const resend = async (id: string): Promise<void> => {
    const saved = await BookingModel.findById(id).lean();
    if (!saved || saved.status !== "confirmed") {
      throw new AppError("Only a confirmed booking can be emailed", 409);
    }
    const { customer, snapshot } = saved;
    await notify(
      id,
      saved.staff,
      {
        serviceName: snapshot.serviceName,
        staffName: snapshot.staffName,
        price: snapshot.price,
        durationMinutes: snapshot.durationMinutes,
        start: saved.start.toISOString(),
      },
      customer,
      saved.answers,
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

    // The transaction has the final say if two people pick one time.
    const id = await insertBooking({
      answers,
      service: service._id,
      staff: found.staff._id,
      start: new Date(start),
      end: new Date(start + service.durationMinutes * 60_000),
      customer: { name, phone, email, locale },
      snapshot: {
        serviceName: localize(service.name, "en"),
        staffName: localize(found.staff.name, "en"),
        price: service.price,
        durationMinutes: service.durationMinutes,
      },
    });

    void notify(id, found.staff._id, confirmation, input, answers);
    return confirmation;
  };

  return { staff, slots, book, resend };
}

export type BookingService = ReturnType<typeof createBookingService>;
