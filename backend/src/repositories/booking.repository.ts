import mongoose from "mongoose";
import { type BookingDocument, BookingModel } from "../models/booking.model";
import { ServiceModel } from "../models/service.model";
import { SettingsModel } from "../models/settings.model";
import { SlotLockModel } from "../models/slot-lock.model";
import { StaffMemberModel } from "../models/staff-member.model";
import { AppError } from "../utils/app-error";
import { type Interval, segmentsFor } from "../utils/slots";

const VISIBLE = { isActive: true, isDeleted: false } as const;

/**
 * Loads bookable services (in the order asked), a stylist who offers all
 * of them and the salon rules. Services or stylist are null if not found.
 */
export async function findBookingContext(
  serviceIds: readonly string[],
  staffId: string,
) {
  const [rows, staff, settings] = await Promise.all([
    ServiceModel.find({ ...VISIBLE, _id: { $in: serviceIds } }).lean(),
    StaffMemberModel.findOne({
      ...VISIBLE,
      _id: staffId,
      services: { $all: serviceIds },
    }).lean(),
    SettingsModel.findOne({ key: "salon" }).lean(),
  ]);
  const services =
    rows.length === serviceIds.length
      ? serviceIds.map((id) => rows.find((row) => String(row._id) === id))
      : [];
  const complete = services.every((row) => row !== undefined);
  return {
    services: complete && services.length ? (services as typeof rows) : null,
    staff,
    settings,
  };
}

/** Returns a stylist's booked intervals that touch the given range. */
export async function findBusyIntervals(
  staffId: string,
  from: Date,
  to: Date,
  ignoreBooking?: string,
): Promise<Interval[]> {
  const rows = await BookingModel.find({
    ...(ignoreBooking && { _id: { $ne: ignoreBooking } }),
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

type NewBooking = Omit<BookingDocument, "_id" | "status" | "emailStatus">;

/**
 * Saves a booking and reserves its time in one transaction.
 * Throws a 409 AppError if any part of that time is already reserved.
 */
export async function insertBooking(booking: NewBooking): Promise<string> {
  const [id] = await insertBookings([booking]);
  return id ?? "";
}

/**
 * Saves several bookings (a group) and reserves their times together: all
 * are saved or none. Throws a 409 AppError if any time is already reserved.
 */
export async function insertBookings(
  bookings: readonly NewBooking[],
): Promise<string[]> {
  const rows = bookings.map((booking) => ({
    ...booking,
    _id: new mongoose.Types.ObjectId(),
  }));
  const locks = rows.flatMap((row) =>
    segmentsFor(row.start.getTime(), row.snapshot.durationMinutes).map(
      (segment) => ({ staff: row.staff, segment, booking: row._id }),
    ),
  );

  try {
    await mongoose.connection.transaction(async (session) => {
      await SlotLockModel.insertMany(locks, { session });
      await BookingModel.create(rows, { session, ordered: true });
    });
  } catch (error) {
    if (isDuplicateKey(error)) throw new AppError("slot_unavailable", 409);
    throw error;
  }
  return rows.map((row) => String(row._id));
}

/**
 * Moves a confirmed booking to a new start in one transaction: its old time
 * is freed and the new time reserved. Throws a 409 if the new time is taken.
 */
export async function moveBooking(
  id: string,
  staff: mongoose.Types.ObjectId,
  start: Date,
  durationMinutes: number,
): Promise<void> {
  const bookingId = new mongoose.Types.ObjectId(id);
  const locks = segmentsFor(start.getTime(), durationMinutes).map(
    (segment) => ({ staff, segment, booking: bookingId }),
  );
  try {
    await mongoose.connection.transaction(async (session) => {
      const moved = await BookingModel.updateOne(
        { _id: bookingId, status: "confirmed" },
        { start, end: new Date(start.getTime() + durationMinutes * 60_000) },
        { session },
      );
      if (!moved.modifiedCount) {
        throw new AppError("Only a confirmed booking can be changed", 409);
      }
      await SlotLockModel.deleteMany({ booking: bookingId }, { session });
      await SlotLockModel.insertMany(locks, { session });
    });
  } catch (error) {
    if (isDuplicateKey(error)) throw new AppError("slot_unavailable", 409);
    throw error;
  }
}

/** Cancels a confirmed booking and frees its time. False if not confirmed. */
export async function cancelBooking(id: string): Promise<boolean> {
  let cancelled = false;
  await mongoose.connection.transaction(async (session) => {
    const result = await BookingModel.updateOne(
      { _id: id, status: "confirmed" },
      { status: "cancelled" },
      { session },
    );
    cancelled = result.modifiedCount === 1;
    if (cancelled) await SlotLockModel.deleteMany({ booking: id }, { session });
  });
  return cancelled;
}
