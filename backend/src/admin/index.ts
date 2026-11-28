import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import type { Env } from "../config/env";
import { BookingModel } from "../models/booking.model";
import {
  FaqModel,
  GalleryModel,
  PageModel,
  TestimonialModel,
} from "../models/content.model";
import { ServiceModel } from "../models/service.model";
import { StaffMemberModel } from "../models/staff-member.model";
import type { BookingService } from "../services/booking.service";
import { AppError } from "../utils/app-error";
import { requireAdmin } from "./auth.middleware";
import { authRouter } from "./auth.routes";
import { adminBookingRouter } from "./bookings.routes";
import { crudRouter } from "./crud";
import { mediaRouter } from "./media.routes";
import { formsRouter, messagesRouter, settingsRouter } from "./salon.routes";
import * as schemas from "./schemas";
import { activityRouter, adminsRouter, rolesRouter } from "./system.routes";

/** Blocks deleting a service or stylist that still has upcoming bookings. */
const noUpcoming = (field: "service" | "staff") => async (id: string) => {
  const upcoming = await BookingModel.exists({
    [field]: id,
    status: "confirmed",
    start: { $gte: new Date() },
  });
  if (upcoming) {
    throw new AppError("It has upcoming bookings. Deactivate it instead.", 409);
  }
};

const keepHomePage = async (id: string) => {
  if (await PageModel.exists({ _id: id, slug: "home" })) {
    throw new AppError("The home page cannot be deleted", 409);
  }
};

/** Every CMS route. Only sign-in routes work without an access token. */
export function adminRouter(env: Env, bookings: BookingService): Router {
  const router = Router();
  router.use(
    rateLimit({
      windowMs: 15 * 60 * 1000,
      limit: 1500,
      standardHeaders: "draft-8",
      legacyHeaders: false,
      message: { success: false, message: "too_many_requests" },
    }),
  );
  router.use("/auth", authRouter(env));
  router.use(requireAdmin(env.JWT_SECRET));

  router.use(
    "/services",
    crudRouter({
      resource: "services",
      model: ServiceModel,
      schema: schemas.serviceSchema,
      searchFields: ["name.en", "name.ar", "category.en"],
      beforeDelete: noUpcoming("service"),
    }),
  );
  router.use(
    "/staff",
    crudRouter({
      resource: "staff",
      model: StaffMemberModel,
      schema: schemas.staffSchema,
      searchFields: ["name.en", "name.ar"],
      beforeDelete: noUpcoming("staff"),
    }),
  );
  router.use(
    "/pages",
    crudRouter({
      resource: "pages",
      model: PageModel,
      schema: schemas.pageSchema,
      searchFields: ["slug", "title.en"],
      beforeDelete: keepHomePage,
    }),
  );
  router.use(
    "/gallery",
    crudRouter({
      resource: "gallery",
      model: GalleryModel,
      schema: schemas.gallerySchema,
      searchFields: ["caption.en"],
    }),
  );
  router.use(
    "/testimonials",
    crudRouter({
      resource: "testimonials",
      model: TestimonialModel,
      schema: schemas.testimonialSchema,
      searchFields: ["author", "quote.en"],
    }),
  );
  router.use(
    "/faqs",
    crudRouter({
      resource: "faqs",
      model: FaqModel,
      schema: schemas.faqSchema,
      searchFields: ["question.en"],
    }),
  );

  router.use("/media", mediaRouter(env.UPLOAD_DIR));
  router.use("/bookings", adminBookingRouter(bookings));
  router.use("/settings", settingsRouter());
  router.use("/forms", formsRouter());
  router.use("/messages", messagesRouter());
  router.use("/admins", adminsRouter());
  router.use("/roles", rolesRouter());
  router.use("/activity", activityRouter());
  return router;
}
