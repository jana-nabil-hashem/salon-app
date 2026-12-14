import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import { z } from "zod";
import type { ManageService } from "../services/manage.service";
import {
  BOOKING_WINDOW_DAYS,
  DEFAULT_LOCALE,
  LOCALES,
} from "../shared/constants";
import { upcomingSalonDays } from "../shared/format";
import { validate } from "../validators/booking.validator";

const tokenSchema = z.object({
  token: z.string().regex(/^[A-Za-z0-9_-]{20,64}$/, "booking_not_found"),
});
const viewSchema = z.object({
  lang: z.enum(LOCALES).default(DEFAULT_LOCALE),
});
const daySchema = z.object({
  date: z.iso
    .date()
    .refine(
      (day) => upcomingSalonDays(BOOKING_WINDOW_DAYS).includes(day),
      "date_out_of_range",
    ),
});
const moveSchema = z.object({
  start: z
    .string()
    .max(40)
    .refine((value) => !Number.isNaN(Date.parse(value)), "start_invalid"),
});
const reviewSchema = z.object({
  rating: z.number().int().min(1).max(5),
  comment: z.string().trim().min(3, "comment_invalid").max(1000),
});

/** The customer's "manage my booking" page: view, move, cancel, review. */
export function manageRouter(service: ManageService): Router {
  const router = Router();
  // Links are secret, but slow down anyone trying to guess them.
  router.use(
    rateLimit({
      windowMs: 15 * 60 * 1000,
      limit: 120,
      standardHeaders: "draft-8",
      legacyHeaders: false,
      message: { success: false, message: "too_many_requests" },
    }),
  );
  router.use((_req, res, next) => {
    // Personal data: never cached, never sent to other sites as a referrer.
    res.setHeader("Cache-Control", "no-store");
    res.setHeader("Referrer-Policy", "no-referrer");
    next();
  });

  router.get("/:token", async (req, res) => {
    const { token } = validate(tokenSchema, req.params);
    const { lang } = validate(viewSchema, req.query);
    res.json({ success: true, data: await service.view(token, lang) });
  });
  router.get("/:token/availability", async (req, res) => {
    const { token } = validate(tokenSchema, req.params);
    const { date } = validate(daySchema, req.query);
    res.json({ success: true, data: await service.slots(token, date) });
  });
  router.post("/:token/cancel", async (req, res) => {
    const { token } = validate(tokenSchema, req.params);
    await service.cancel(token);
    res.status(204).end();
  });
  router.post("/:token/move", async (req, res) => {
    const { token } = validate(tokenSchema, req.params);
    const { start } = validate(moveSchema, req.body);
    await service.move(token, start);
    res.status(204).end();
  });
  router.post("/:token/review", async (req, res) => {
    const { token } = validate(tokenSchema, req.params);
    await service.review(token, validate(reviewSchema, req.body));
    res.status(201).json({ success: true, data: null });
  });
  return router;
}
