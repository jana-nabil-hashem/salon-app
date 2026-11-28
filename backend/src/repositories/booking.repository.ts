import mongoose from "mongoose";
import { type BookingDocument, BookingModel } from "../models/booking.model";
import { ServiceModel } from "../models/service.model";
import { SettingsModel } from "../models/settings.model";
import { SlotLockModel } from "../models/slot-lock.model";
import { StaffMemberModel } from "../models/staff-member.model";
import { AppError } from "../utils/app-error";
import { type Interval, segmentsFor } from "../utils/slots";

const VISIBLE = { isActive: true, isDeleted: false } as const;

/** Loads a bookable service, stylist and the salon rules, or nulls. */
export async function findBookingContext(serviceId: string, staffId: string) {
  const [service, staff, settings] = await Promise.all([
    ServiceModel.findOne({ ...VISIBLE, _id: serviceId }).lean(),
    StaffMemberModel.findOne({
      ...VISIBLE,
      _id: staffId,
      services: serviceId,
    }).lean(),
    SettingsModel.findOne({ key: "salon" }).lean(),
  ]);
  return { service, staff, settings };
}

/** Returns a stylist's booked intervals that touch the given range. */
export async function findBusyIntervals(
  staffId: string,
  from: Date,
  to: Date,
): Promise<Interval[]> {
  const rows = await BookingModel.find({
    staff: staffId,
    status: { $ne: "cancelled" },
    start: { $lt: to },
    end: { $gt: from },
  })
    .select("start end")
    .lean();
  return rows.map((row) => ({
    start: row.start.getTime(),
    end: row.end.getTime(),
  }));
}

const isDuplicateKey = (error: unknown): boolean =>
  error instanceof Error && "code" in error && error.code === 11000;

/**
 * Saves a booking and reserves its time in one transaction.
 * Throws a 409 AppError if any part of that time is already reserved.
 */
export async function insertBooking(
  booking: Omit<BookingDocument, "_id" | "status" | "emailStatus">,
): Promise<string> {
  const id = new mongoose.Types.ObjectId();
  const locks = segmentsFor(
    booking.start.getTime(),
    booking.snapshot.durationMinutes,
  ).map((segment) => ({ staff: booking.staff, segment, booking: id }));

  try {
    await mongoose.connection.transaction(async (session) => {
      await SlotLockModel.insertMany(locks, { session });
      await BookingModel.create([{ ...booking, _id: id }], { session });
    });
  } catch (error) {
    if (isDuplicateKey(error)) throw new AppError("slot_unavailable", 409);
    throw error;
  }
  return String(id);
}
