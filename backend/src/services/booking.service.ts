import type { Env } from "../config/env";
import type { Mailer } from "../emails/mailer";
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
    const { name, phone, email, locale } = input;
    const confirmation: BookingConfirmation = {
      serviceName: localize(service.name, locale),
      staffName: localize(found.staff.name, locale),
      start: new Date(start).toISOString(),
      durationMinutes: service.durationMinutes,
      price: service.price,
    };

    // The transaction has the final say if two people pick one time.
    await insertBooking({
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

    void sendBookingEmails(mailer, env.OWNER_EMAIL, confirmation, input);
    return confirmation;
  };

  return { staff, slots, book };
}

export type BookingService = ReturnType<typeof createBookingService>;
