import {
  findBookingContext,
  findBusyIntervals,
} from "../repositories/booking.repository";
import { AppError } from "../utils/app-error";
import { freeStartTimes, salonInstant } from "../utils/slots";

export interface SlotQuery {
  /** One or more services, done one after another. */
  readonly serviceIds: readonly string[];
  readonly staffId: string;
  readonly date: string;
  /** A booking being moved: its own time does not count as busy. */
  readonly ignoreBooking?: string;
}

const MINUTE = 60_000;

/** Returns the choice details and its free start times for one salon day. */
export async function findAvailability(query: SlotQuery) {
  const { services, staff, settings } = await findBookingContext(
    query.serviceIds,
    query.staffId,
  );
  if (!services || !staff) throw new AppError("invalid_choice", 422);
  const durationMinutes = services.reduce(
    (sum, item) => sum + item.durationMinutes,
    0,
  );
  if (!settings) {
    throw new AppError("Booking is not set up yet", 503);
  }

  const dayStart = salonInstant(query.date, 0);
  const dayEnd = dayStart + 26 * 60 * MINUTE;
  const booked = await findBusyIntervals(
    query.staffId,
    new Date(dayStart),
    new Date(dayEnd),
    query.ignoreBooking,
  );
  const timeOff = staff.timeOff.map((off) => ({
    start: off.from.getTime(),
    end: off.to.getTime(),
  }));

  const starts = freeStartTimes({
    date: query.date,
    durationMinutes,
    intervalMinutes: settings.slotIntervalMinutes,
    salonHours: settings.openingHours,
    staffHours: staff.weeklyHours,
    holidays: settings.holidays,
    busy: [...booked, ...timeOff],
    earliest: Date.now() + settings.minNoticeMinutes * MINUTE,
  });

  return { services, staff, starts, durationMinutes };
}
