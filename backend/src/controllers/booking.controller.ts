import type { RequestHandler, Response } from "express";
import type { BookingService } from "../services/booking.service";
import type { ApiSuccess } from "../shared/api";
import {
  availabilitySchema,
  bookingSchema,
  groupAvailabilitySchema,
  groupBookingSchema,
  languageSchema,
  serviceParamsSchema,
  staffQuerySchema,
  validate,
} from "../validators/booking.validator";

function send<T>(res: Response, data: T, status = 200): void {
  const body: ApiSuccess<T> = { success: true, data };
  // Availability and personal results must never come from a cache.
  res.setHeader("Cache-Control", "no-store");
  res.status(status).json(body);
}

/** Request handlers for the booking routes. */
export function bookingController(service: BookingService) {
  const staff: RequestHandler = async (req, res) => {
    const { serviceId } = validate(serviceParamsSchema, req.params);
    const { lang } = validate(languageSchema, req.query);
    send(res, await service.staff(serviceId, lang));
  };
  const slots: RequestHandler = async (req, res) => {
    send(res, await service.slots(validate(availabilitySchema, req.query)));
  };
  const create: RequestHandler = async (req, res) => {
    const input = validate(bookingSchema, req.body);
    send(res, await service.book(input), 201);
  };
  /** Stylists who offer every chosen service. */
  const staffFor: RequestHandler = async (req, res) => {
    const { serviceIds, lang } = validate(staffQuerySchema, req.query);
    send(res, await service.staff(serviceIds, lang));
  };
  /** Times when a whole group can start together. */
  const groupSlots: RequestHandler = async (req, res) => {
    send(
      res,
      await service.groupSlots(validate(groupAvailabilitySchema, req.query)),
    );
  };
  const createGroup: RequestHandler = async (req, res) => {
    const input = validate(groupBookingSchema, req.body);
    send(res, await service.bookGroup(input), 201);
  };
  return { staff, staffFor, slots, create, groupSlots, createGroup };
}
