import { type Response, Router } from "express";
import mongoose from "mongoose";
import { z } from "zod";
import { BOOKING_STATUSES, BookingModel } from "../models/booking.model";
import { ContactMessageModel } from "../models/form.model";
import { SlotLockModel } from "../models/slot-lock.model";
import { StaffMemberModel } from "../models/staff-member.model";
import type { BookingService } from "../services/booking.service";
import { AppError } from "../utils/app-error";
import { logger } from "../utils/logger";
import { escapeRegex } from "../utils/text";
import { bookingSchema, validate } from "../validators/booking.validator";
import {
  currentAdmin,
  logActivity,
  requirePermission,
} from "./auth.middleware";
import { idSchema, listSchema } from "./crud";
import { objectId } from "./schemas";

const filterSchema = listSchema.extend({
  status: z.enum(BOOKING_STATUSES).optional(),
  staffId: objectId.optional(),
  // A stylist's role, such as "Nail artist", in English or Arabic.
  role: z.string().trim().max(80).optional(),
  from: z.iso.datetime({ offset: true }).optional(),
  to: z.iso.datetime({ offset: true }).optional(),
  /** The other bookings made together with one (a group visit). */
  group: objectId.optional(),
});

/** Adds how many people each group booking was made for. */
async function withGroupSize<T extends { group?: mongoose.Types.ObjectId }>(
  rows: T[],
): Promise<(T & { groupSize?: number })[]> {
  const groups = [
    ...new Set(rows.flatMap((row) => (row.group ? [String(row.group)] : []))),
  ];
  if (!groups.length) return rows;
  const counts = await BookingModel.aggregate<{
    _id: mongoose.Types.ObjectId;
    size: number;
  }>([
    {
      $match: {
        group: { $in: groups.map((id) => new mongoose.Types.ObjectId(id)) },
      },
    },
    { $group: { _id: "$group", size: { $sum: 1 } } },
  ]);
  const sizes = new Map(counts.map((count) => [String(count._id), count.size]));
  return rows.map((row) =>
    row.group ? { ...row, groupSize: sizes.get(String(row.group)) } : row,
  );
}
const statusSchema = z.strictObject({
  status: z.enum(["cancelled", "completed", "no_show"]),
});

/**
 * Limits a stylist's account to that stylist's bookings. Owners and other
 * admins (no linked stylist) reach every booking.
 */
function ownBookings(res: Response): { staff?: string } {
  const { staffId } = currentAdmin(res);
  return staffId ? { staff: staffId } : {};
}

/** 404 for a booking that does not exist or belongs to another stylist. */
async function assertReachable(id: string, res: Response): Promise<void> {
  if (!(await BookingModel.exists({ _id: id, ...ownBookings(res) }))) {
    throw new AppError("Not found", 404);
  }
}

/** The stylists a filter keeps: one stylist, everyone with a role, or all. */
async function staffFilter(staffId?: string, role?: string) {
  if (staffId) return { staff: staffId };
  if (!role) return {};
  const exact = { $regex: `^${escapeRegex(role)}$`, $options: "i" };
  const members = await StaffMemberModel.find(
    { $or: [{ "role.en": exact }, { "role.ar": exact }] },
    { _id: 1 },
  ).lean();
  return { staff: { $in: members.map((m) => m._id) } };
}

/** Changes a confirmed booking; cancelling frees its time in the same transaction. */
async function changeStatus(
  id: string,
  status: string,
  scope: { staff?: string },
) {
  let updated: unknown = null;
  await mongoose.connection.transaction(async (session) => {
    updated = await BookingModel.findOneAndUpdate(
      { _id: id, status: "confirmed", ...scope },
      { status },
      { new: true, session },
    ).lean();
    if (updated && status === "cancelled") {
      await SlotLockModel.deleteMany({ booking: id }, { session });
    }
  });
  if (!updated) {
    throw new AppError("Only a confirmed booking can be changed", 409);
  }
  return updated;
}

/** Booking list, details, walk-in creation and status changes. */
export function adminBookingRouter(service: BookingService): Router {
  const router = Router();
  router.use(requirePermission("bookings"));

  router.get("/", async (req, res) => {
    const query = validate(filterSchema, req.query);
    const { page, limit, term, status, staffId, role, from, to, group } = query;
    const pattern = term && { $regex: escapeRegex(term), $options: "i" };
    const filter = {
      ...(status && { status }),
      ...(group && { group }),
      ...(await staffFilter(staffId, role)),
      // Last, so a stylist's own filter always wins.
      ...ownBookings(res),
      ...((from || to) && {
        start: { ...(from && { $gte: from }), ...(to && { $lt: to }) },
      }),
      ...(pattern && {
        $or: [
          { "customer.name": pattern },
          { "customer.phone": pattern },
          { "customer.email": pattern },
        ],
      }),
    };
    const [data, total] = await Promise.all([
      BookingModel.find(filter)
        .sort({ start: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      BookingModel.countDocuments(filter),
    ]);
    const totalPages = Math.ceil(total / limit);
    res.json({
      success: true,
      data: await withGroupSize(data),
      meta: { page, limit, total, totalPages },
    });
  });

  router.get("/summary", async (_req, res) => {
    const now = new Date();
    const dayAhead = new Date(now.getTime() + 86_400_000);
    const own = ownBookings(res);
    const [next24Hours, upcoming, newMessages] = await Promise.all([
      BookingModel.countDocuments({
        status: "confirmed",
        start: { $gte: now, $lt: dayAhead },
        ...own,
      }),
      BookingModel.countDocuments({
        status: "confirmed",
        start: { $gte: now },
        ...own,
      }),
      // Contact messages are the salon's, not a stylist's.
      own.staff
        ? 0
        : ContactMessageModel.countDocuments({
            status: "new",
            isDeleted: false,
          }),
    ]);
    res.json({ success: true, data: { next24Hours, upcoming, newMessages } });
  });

  router.get("/:id", async (req, res) => {
    const { id } = validate(idSchema, req.params);
    const data = await BookingModel.findOne({
      _id: id,
      ...ownBookings(res),
    }).lean();
    if (!data) throw new AppError("Not found", 404);
    res.json({ success: true, data });
  });

  router.post("/", async (req, res) => {
    const input = validate(bookingSchema, req.body);
    const { staffId } = currentAdmin(res);
    if (staffId && input.staffId !== staffId) {
      throw new AppError("You can only add bookings for yourself", 403);
    }
    const data = await service.book(input);
    await logActivity(req, res, "bookings");
    res.status(201).json({ success: true, data });
  });

  router.post("/:id/resend-email", async (req, res) => {
    const { id } = validate(idSchema, req.params);
    await assertReachable(id, res);
    await service.resend(id);
    await logActivity(req, res, "bookings", id);
    res.status(204).end();
  });

  router.patch("/:id", async (req, res) => {
    const { id } = validate(idSchema, req.params);
    const { status } = validate(statusSchema, req.body);
    await assertReachable(id, res);
    const data = await changeStatus(id, status, ownBookings(res));
    await logActivity(req, res, "bookings", id);
    // After a visit, the customer is asked for a review; after a no-show,
    // she is told she missed it. Both in the background.
    if (status === "completed") {
      void service
        .requestReview(id)
        .catch((error: unknown) =>
          logger.error({ err: error }, "Review request not sent"),
        );
    }
    if (status === "no_show") {
      void service
        .sendMissedNotice(id)
        .catch((error: unknown) =>
          logger.error({ err: error }, "Missed notice not sent"),
        );
    }
    res.json({ success: true, data });
  });

  return router;
}
