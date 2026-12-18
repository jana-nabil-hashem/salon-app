import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import { bookingController } from "../controllers/booking.controller";
import type { BookingService } from "../services/booking.service";

/** Public booking routes. Creating a booking has a much tighter rate limit. */
export function bookingRouter(service: BookingService): Router {
  const router = Router();
  const controller = bookingController(service);
  const createLimit = rateLimit({
    windowMs: 60 * 60 * 1000,
    limit: 10,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: { success: false, message: "too_many_requests" },
  });

  router.get("/services/:serviceId/staff", controller.staff);
  router.get("/staff-for", controller.staffFor);
  router.get("/availability", controller.slots);
  router.get("/group-availability", controller.groupSlots);
  router.post("/bookings", createLimit, controller.create);
  router.post("/bookings/group", createLimit, controller.createGroup);
  return router;
}
