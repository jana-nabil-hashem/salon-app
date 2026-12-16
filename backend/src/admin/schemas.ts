import { z } from "zod";
import { SECTION_TYPES } from "../models/content.model";
import { FIELD_TYPES } from "../models/form.model";
import { HIGHLIGHTS } from "../models/settings.model";
import { THEME_IDS } from "../shared/themes";

// Every object is strict: unknown keys are rejected, never saved.
const short = z.string().trim().min(1).max(200);
const long = z.string().trim().min(1).max(5000);

const localized = (text: z.ZodString) =>
  z.strictObject({ en: text, ar: z.string().trim().max(5000).optional() });

export const title = localized(short);
export const paragraph = localized(long);
export const objectId = z.string().regex(/^[a-f0-9]{24}$/i, "id_invalid");
const slug = z
  .string()
  .max(80)
  .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "Use lowercase letters, numbers and -");
/** A file name returned by the upload endpoint, or "" to remove the image. */
export const image = z
  .string()
  .max(120)
  .regex(/^([a-f0-9-]+\.(jpg|png|webp))?$/);
/** A site path or a web, phone or email link; never "javascript:". */
const link = z
  .string()
  .max(500)
  .regex(/^($|\/(?!\/)|https:\/\/|tel:|mailto:)/);
const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);
const order = z.number().int().min(0).max(10_000);

const dayHours = z
  .strictObject({
    day: z.number().int().min(0).max(6),
    opens: time,
    closes: time,
  })
  .refine((h) => h.opens < h.closes, "Closing must be after opening");
const week = z
  .array(dayHours)
  .max(7)
  .refine(
    (d) => new Set(d.map((h) => h.day)).size === d.length,
    "Repeated day",
  );

const publishable = {
  isPublished: z.boolean().optional(),
  order: order.optional(),
};

export const serviceSchema = z.strictObject({
  slug,
  name: title,
  // null removes a saved value.
  description: paragraph.nullable().optional(),
  category: title.nullable().optional(),
  durationMinutes: z.number().int().min(5).max(600).multipleOf(5),
  price: z.number().min(0).max(100_000),
  // null ends the offer.
  salePrice: z.number().min(0).max(100_000).nullable().optional(),
  image: image.optional(),
  order: order.optional(),
  isActive: z.boolean().optional(),
});

export const staffSchema = z.strictObject({
  name: title,
  role: title.nullable().optional(),
  bio: paragraph.nullable().optional(),
  image: image.optional(),
  services: z.array(objectId).max(200),
  weeklyHours: week,
  timeOff: z
    .array(
      z
        .strictObject({
          from: z.iso.datetime({ offset: true }),
          to: z.iso.datetime({ offset: true }),
          reason: z.string().max(200).optional(),
        })
        .refine((t) => Date.parse(t.from) < Date.parse(t.to), "Invalid range"),
    )
    .max(200)
    .optional(),
  order: order.optional(),
  isActive: z.boolean().optional(),
});

const section = z.strictObject({
  type: z.enum(SECTION_TYPES),
  visible: z.boolean().optional(),
  eyebrow: title.optional(),
  title: title.optional(),
  body: paragraph.optional(),
  image: image.optional(),
  buttonLabel: title.optional(),
  buttonHref: link.optional(),
  items: z
    .array(z.strictObject({ title, body: paragraph.optional() }))
    .max(12)
    .optional(),
});

export const pageSchema = z.strictObject({
  slug,
  title,
  sections: z.array(section).max(30),
  showInNavigation: z.boolean().optional(),
  // null removes a saved value.
  seoTitle: title.nullable().optional(),
  seoDescription: title.nullable().optional(),
  ...publishable,
});

export const gallerySchema = z.strictObject({
  image: image.min(1),
  caption: title.optional(),
  ...publishable,
});

export const testimonialSchema = z.strictObject({
  author: short,
  quote: paragraph,
  rating: z.number().int().min(1).max(5).optional(),
  image: image.optional(),
  ...publishable,
});

export const faqSchema = z.strictObject({
  question: title,
  answer: paragraph,
  ...publishable,
});

const formField = z
  .strictObject({
    key: z.string().regex(/^[a-z][a-z0-9_]{0,39}$/),
    type: z.enum(FIELD_TYPES),
    label: title,
    help: title.optional(),
    required: z.boolean(),
    visible: z.boolean(),
    options: z
      .array(z.strictObject({ value: short, label: title }))
      .max(30)
      .default([]),
  })
  .refine((f) => f.type !== "select" || f.options.length > 0, "Add options");

export const formSchema = z.strictObject({
  fields: z
    .array(formField)
    .max(20)
    .refine(
      (f) => new Set(f.map((x) => x.key)).size === f.length,
      "Repeated key",
    ),
});

const optionalText = z.string().trim().max(300).optional();

export const settingsSchema = z
  .strictObject({
    salonName: title,
    openingHours: week,
    holidays: z.array(z.iso.date()).max(200),
    slotIntervalMinutes: z.number().int().min(5).max(240).multipleOf(5),
    minNoticeMinutes: z.number().int().min(0).max(10_080),
    contact: z.strictObject({
      phone: optionalText,
      whatsapp: optionalText,
      email: z.union([z.email(), z.literal("")]).optional(),
      address: title.optional(),
      mapUrl: link.optional(),
    }),
    social: z.strictObject({
      instagram: link.optional(),
      facebook: link.optional(),
      tiktok: link.optional(),
    }),
    logo: image.optional(),
    theme: z.enum(THEME_IDS),
    seoDescription: title.optional(),
    highlights: z.array(z.enum(HIGHLIGHTS)).max(HIGHLIGHTS.length),
  })
  .partial();
