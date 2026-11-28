import type { Env } from "../config/env";
import type { Mailer } from "../emails/mailer";
import {
  findServiceStaff,
  findSlots,
  insertBooking,
  type SlotQuery,
} from "../repositories/booking.repository";
import { readCatalog } from "../repositories/catalog.repository";
import { DatabaseError } from "../repositories/supabase-client";
import type {
  BookingConfirmation,
  ServiceStaff,
  Slot,
} from "../shared/booking";
import { toSalonDay } from "../shared/format";
import { AppError } from "../utils/app-error";
import { logger } from "../utils/logger";
import type { BookingInput } from "../validators/booking.validator";
import { sendBookingEmails } from "./notification.service";

const slotTaken = () => new AppError("slot_unavailable", 409);

function toBookingError(error: unknown): AppError {
  if (error instanceof AppError) return error;
  if (error instanceof DatabaseError) {
    if (error.detail.includes("slot_unavailable")) return slotTaken();
    if (error.detail.includes("invalid_")) {
      return new AppError("invalid_details", 422);
    }
  }
  logger.error({ err: error }, "Booking request failed");
  return new AppError("Booking is unavailable right now", 502);
}

/** Creates the booking operations: stylists, free times and saving a booking. */
export function createBookingService(env: Env, mailer: Mailer | null) {
  const database = () => {
    const { SUPABASE_URL: url, SUPABASE_KEY: key } = env;
    if (!url || !key) throw new AppError("The database is not configured", 503);
    return { url, key };
  };

  const run = <T>(task: () => Promise<T>): Promise<T> =>
    task().catch((error: unknown) => {
      throw toBookingError(error);
    });

  const futureSlots = async (query: SlotQuery): Promise<Slot[]> => {
    const slots = await findSlots(database(), query);
    return slots.filter((slot) => Date.parse(slot.start) > Date.now());
  };

  /** Re-checks the choice, saves it, then emails without delaying the reply. */
  const book = async (input: BookingInput): Promise<BookingConfirmation> => {
    const { serviceId, staffId } = input;
    const [catalog, staff] = await Promise.all([
      readCatalog(database()),
      findServiceStaff(database(), serviceId),
    ]);
    const service = catalog.services.find((item) => item.id === serviceId);
    const member = staff.find((item) => item.id === staffId);
    if (!service || !member) throw new AppError("invalid_choice", 422);

    const date = toSalonDay(new Date(input.start));
    const slots = await futureSlots({ serviceId, staffId, date });
    const slot = slots.find(
      (item) => Date.parse(item.start) === Date.parse(input.start),
    );
    if (!slot) throw slotTaken();

    // The database function has the final say if two people pick one time.
    await insertBooking(database(), { ...input, start: slot.start });

    const confirmation: BookingConfirmation = {
      serviceName: service.name,
      staffName: member.name,
      start: slot.start,
      durationMinutes: service.durationMinutes,
      price: service.price,
    };
    void sendBookingEmails(mailer, env.OWNER_EMAIL, confirmation, input);
    return confirmation;
  };

  return {
    staff: (serviceId: number): Promise<ServiceStaff> =>
      run(() => findServiceStaff(database(), serviceId)),
    slots: (query: SlotQuery): Promise<Slot[]> => run(() => futureSlots(query)),
    book: (input: BookingInput) => run(() => book(input)),
  };
}

export type BookingService = ReturnType<typeof createBookingService>;
