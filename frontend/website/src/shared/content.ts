import { z } from "zod";

// Public CMS content, already translated by the backend.
const text = z.string().optional();

export const sectionSchema = z.object({
  type: z.string(),
  eyebrow: text,
  title: text,
  body: text,
  image: text,
  buttonLabel: text,
  buttonHref: text,
  items: z.array(z.object({ title: z.string(), body: text })).default([]),
});

export const pageSchema = z.object({
  slug: z.string(),
  title: z.string(),
  sections: z.array(sectionSchema),
  seoTitle: text,
  seoDescription: text,
});

export const siteSchema = z.object({
  salonName: text,
  seoDescription: text,
  /** Uploaded file name of the logo. */
  logo: text,
  /** Color preset id; see shared/themes.ts. */
  theme: text,
  contact: z
    .object({ phone: text, whatsapp: text, email: text, address: text })
    .partial()
    .optional(),
  openingHours: z
    .array(z.object({ day: z.number(), opens: z.string(), closes: z.string() }))
    .default([]),
  holidays: z.array(z.string()).default([]),
  highlights: z.array(z.string()).default([]),
});

export const serviceListSchema = z.array(
  z.object({
    id: z.string(),
    name: z.string(),
    description: text,
    image: text,
    category: text,
    durationMinutes: z.number(),
    price: z.number(),
    originalPrice: z.number().nullable().default(null),
  }),
);

export const teamListSchema = z.array(
  z.object({
    id: z.string(),
    name: z.string(),
    role: text,
    image: text,
    rating: z
      .object({ average: z.number(), count: z.number() })
      .nullable()
      .default(null),
  }),
);

export const galleryListSchema = z.array(
  z.object({ id: z.string(), image: z.string(), caption: text }),
);

export const testimonialListSchema = z.array(
  z.object({
    id: z.string(),
    author: z.string(),
    quote: z.string(),
    rating: z.number().int().min(1).max(5).optional(),
    serviceName: z.string().optional(),
    staffName: z.string().optional(),
    createdAt: z.string().optional(),
  }),
);

export const faqListSchema = z.array(
  z.object({ id: z.string(), question: z.string(), answer: z.string() }),
);

export type Section = z.infer<typeof sectionSchema>;
export type Page = z.infer<typeof pageSchema>;
export type Site = z.infer<typeof siteSchema>;
export type ServiceCard = z.infer<typeof serviceListSchema>[number];
export type TeamCard = z.infer<typeof teamListSchema>[number];
export type GalleryImage = z.infer<typeof galleryListSchema>[number];
export type Testimonial = z.infer<typeof testimonialListSchema>[number];
export type Faq = z.infer<typeof faqListSchema>[number];
