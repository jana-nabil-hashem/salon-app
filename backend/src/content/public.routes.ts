import { type RequestHandler, Router } from "express";
import { rateLimit } from "express-rate-limit";
import { z } from "zod";
import type { Env } from "../config/env";
import type { Mailer } from "../emails/mailer";
import {
  FaqModel,
  GalleryModel,
  PageModel,
  TestimonialModel,
} from "../models/content.model";
import { ContactMessageModel, FORM_KEYS } from "../models/form.model";
import { ServiceModel, servicePrice } from "../models/service.model";
import { SettingsModel } from "../models/settings.model";
import { StaffMemberModel } from "../models/staff-member.model";
import { staffRatings } from "../repositories/rating.repository";
import { sendContactNotice } from "../services/notification.service";
import type { Locale } from "../shared/constants";
import { customerSchema } from "../shared/schemas";
import { AppError } from "../utils/app-error";
import { languageSchema, validate } from "../validators/booking.validator";
import { answersSchema, checkAnswers, publicForm } from "./form.service";
import { localizeDeep } from "./localize";

const PUBLISHED = { isPublished: true, isDeleted: false };
const ACTIVE = { isActive: true, isDeleted: false };
const SORT = { order: 1, createdAt: 1 } as const;
const slugSchema = z.object({
  slug: z
    .string()
    .max(80)
    .regex(/^[a-z0-9-]+$/),
});

const contactSchema = customerSchema.extend({
  message: z
    .string()
    .trim()
    .min(5, "message_invalid")
    .max(2000, "message_invalid"),
  answers: answersSchema,
  website: z.string().max(0).optional(),
});

/** Wraps a loader: validates the language and returns localized data. */
const read =
  (
    load: (params: unknown, locale: Locale) => Promise<unknown>,
  ): RequestHandler =>
  async (req, res) => {
    const { lang } = validate(languageSchema, req.query);
    const data = await load(req.params, lang);
    if (data === null) throw new AppError("Not found", 404);
    res.json({ success: true, data: localizeDeep(data, lang) });
  };

async function siteData() {
  const [settings, navigation] = await Promise.all([
    SettingsModel.findOne({ key: "salon" })
      .select(
        "-_id salonName openingHours holidays contact social logo seoDescription highlights",
      )
      .lean(),
    PageModel.find({ ...PUBLISHED, showInNavigation: true })
      .sort(SORT)
      .select("-_id slug title")
      .lean(),
  ]);
  return { ...settings, navigation };
}

/** Read-only website content, plus the contact form. */
export function publicContentRouter(env: Env, mailer: Mailer | null): Router {
  const router = Router();
  const content = "-isDeleted -isPublished -__v -createdAt -updatedAt";

  router.get("/site", read(siteData));
  router.get(
    "/pages",
    read(() =>
      PageModel.find(PUBLISHED)
        .sort(SORT)
        .select("slug title updatedAt")
        .lean(),
    ),
  );
  router.get(
    "/pages/:slug",
    read(async (params) => {
      const { slug } = validate(slugSchema, params);
      const page = await PageModel.findOne({ ...PUBLISHED, slug })
        .select(content)
        .lean();
      return (
        page && { ...page, sections: page.sections.filter((s) => s.visible) }
      );
    }),
  );
  router.get(
    "/services",
    read(() =>
      ServiceModel.find(ACTIVE)
        .sort(SORT)
        .select(
          "slug name description category durationMinutes price salePrice featured image",
        )
        .lean()
        .then((rows) =>
          rows.map(({ salePrice: _sale, ...row }) => ({
            ...row,
            ...servicePrice({ price: row.price, salePrice: _sale }),
            featured: row.featured ?? false,
          })),
        ),
    ),
  );
  router.get(
    "/services/:slug/details",
    read(async (params) => {
      const { slug } = validate(slugSchema, params);
      const row = await ServiceModel.findOne({ ...ACTIVE, slug })
        .select(
          "slug name description category durationMinutes price salePrice featured image",
        )
        .lean();
      if (!row) return null;
      const { salePrice, ...rest } = row;
      return {
        ...rest,
        ...servicePrice({ price: rest.price, salePrice }),
        featured: rest.featured ?? false,
      };
    }),
  );
  router.get(
    "/team",
    read(async () => {
      const [team, ratings] = await Promise.all([
        StaffMemberModel.find(ACTIVE)
          .sort(SORT)
          .select("name role bio image services")
          .lean(),
        staffRatings(),
      ]);
      return team.map((member) => ({
        ...member,
        rating: ratings.get(String(member._id)) ?? null,
      }));
    }),
  );
  router.get(
    "/gallery",
    read(() => GalleryModel.find(PUBLISHED).sort(SORT).select(content).lean()),
  );
  router.get(
    "/testimonials",
    read(() =>
      TestimonialModel.find(PUBLISHED)
        .sort(SORT)
        // Which booking a review came from stays private.
        .select("-isDeleted -isPublished -__v -updatedAt -booking -staff")
        .lean(),
    ),
  );
  router.get(
    "/faqs",
    read(() => FaqModel.find(PUBLISHED).sort(SORT).select(content).lean()),
  );
  router.get("/forms/:key", async (req, res) => {
    const { key } = validate(z.object({ key: z.enum(FORM_KEYS) }), req.params);
    const { lang } = validate(languageSchema, req.query);
    res.json({ success: true, data: { fields: await publicForm(key, lang) } });
  });

  const contactLimit = rateLimit({
    windowMs: 60 * 60 * 1000,
    limit: 5,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: { success: false, message: "too_many_requests" },
  });
  router.post("/contact", contactLimit, async (req, res) => {
    const {
      website: _trap,
      answers,
      ...input
    } = validate(contactSchema, req.body);
    const checked = await checkAnswers("contact", answers);
    await ContactMessageModel.create({ ...input, answers: checked });
    void sendContactNotice(mailer, env.OWNER_EMAIL, {
      ...input,
      answers: checked,
    });
    res.status(201).json({ success: true, data: null });
  });

  return router;
}
