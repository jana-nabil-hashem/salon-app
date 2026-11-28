import { Router } from "express";
import mongoose from "mongoose";
import { z } from "zod";
import { BOOKING_STATUSES, BookingModel } from "../models/booking.model";
import { ContactMessageModel } from "../models/form.model";
import { SlotLockModel } from "../models/slot-lock.model";
import type { BookingService } from "../services/booking.service";
import { AppError } from "../utils/app-error";
import { escapeRegex } from "../utils/text";
import { bookingSchema, validate } from "../validators/booking.validator";
import { logActivity, requirePermission } from "./auth.middleware";
import { idSchema, listSchema } from "./crud";
import { objectId } from "./schemas";

const filterSchema = listSchema.extend({
  status: z.enum(BOOKING_STATUSES).optional(),
  staffId: objectId.optional(),
  from: z.iso.datetime({ offset: true }).optional(),
  to: z.iso.datetime({ offset: true }).optional(),
});
const statusSchema = z.strictObject({
  status: z.enum(["cancelled", "completed", "no_show"]),
});

/** Changes a confirmed booking; cancelling frees its time in the same transaction. */
async function changeStatus(id: string, status: string) {
  let updated: unknown = null;
  await mongoose.connection.transaction(async (session) => {
    updated = await BookingModel.findOneAndUpdate(
      { _id: id, status: "confirmed" },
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
    const { page, limit, term, status, staffId, from, to } = query;
    const pattern = term && { $regex: escapeRegex(term), $options: "i" };
    const filter = {
      ...(status && { status }),
      ...(staffId && { staff: staffId }),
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
    res.json({ success: true, data, meta: { page, limit, total, totalPages } });
  });

  router.get("/summary", async (_req, res) => {
    const now = new Date();
    const dayAhead = new Date(now.getTime() + 86_400_000);
    const [next24Hours, upcoming, newMessages] = await Promise.all([
      BookingModel.countDocuments({
        status: "confirmed",
        start: { $gte: now, $lt: dayAhead },
      }),
      BookingModel.countDocuments({
        status: "confirmed",
        start: { $gte: now },
      }),
      ContactMessageModel.countDocuments({ status: "new", isDeleted: false }),
    ]);
    res.json({ success: true, data: { next24Hours, upcoming, newMessages } });
  });

  router.get("/:id", async (req, res) => {
    const { id } = validate(idSchema, req.params);
    const data = await BookingModel.findById(id).lean();
    if (!data) throw new AppError("Not found", 404);
    res.json({ success: true, data });
  });

  router.post("/", async (req, res) => {
    const data = await service.book(validate(bookingSchema, req.body));
    await logActivity(req, res, "bookings");
    res.status(201).json({ success: true, data });
  });

  router.post("/:id/resend-email", async (req, res) => {
    const { id } = validate(idSchema, req.params);
    await service.resend(id);
    await logActivity(req, res, "bookings", id);
    res.status(204).end();
  });

  router.patch("/:id", async (req, res) => {
    const { id } = validate(idSchema, req.params);
    const { status } = validate(statusSchema, req.body);
    const data = await changeStatus(id, status);
    await logActivity(req, res, "bookings", id);
    res.json({ success: true, data });
  });

  return router;
}
