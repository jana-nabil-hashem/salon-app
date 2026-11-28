import { z } from "zod";

// What the API returns. Missing texts become "" so every input is controlled.
const text = z
  .object({ en: z.string().default(""), ar: z.string().default("") })
  .nullish()
  .transform((value) => value ?? { en: "", ar: "" });
const optional = z
  .string()
  .nullish()
  .transform((value) => value ?? "");

export const SECTION_LABELS = {
  hero: "Main banner",
  features: "Highlights",
  services: "Services list",
  about: "About",
  team: "Team",
  gallery: "Gallery",
  testimonials: "Testimonials",
  faq: "Questions",
  hours: "Opening hours",
  cta: "Booking call-out",
  text: "Free text",
} as const;
export type SectionType = keyof typeof SECTION_LABELS;
export const SECTION_TYPES = Object.keys(SECTION_LABELS) as SectionType[];

/** Which inputs the website actually shows for each section type. */
export const USES = {
  image: ["hero", "about", "text", "cta"],
  button: ["hero", "about", "text", "cta"],
  body: [
    "hero",
    "features",
    "services",
    "about",
    "team",
    "gallery",
    "testimonials",
    "faq",
    "hours",
    "cta",
    "text",
  ],
  eyebrow: [
    "hero",
    "features",
    "services",
    "about",
    "team",
    "gallery",
    "testimonials",
    "faq",
    "hours",
    "text",
  ],
  items: ["features"],
} as const satisfies Record<string, readonly SectionType[]>;

const sectionSchema = z.object({
  type: z.enum(SECTION_TYPES),
  visible: z.boolean().default(true),
  eyebrow: text,
  title: text,
  body: text,
  image: optional,
  buttonLabel: text,
  buttonHref: optional,
  items: z.array(z.object({ title: text, body: text })).default([]),
});

export const pageSchema = z.object({
  _id: z.string(),
  slug: z.string(),
  title: text,
  sections: z.array(sectionSchema),
  seoTitle: text,
  seoDescription: text,
  isPublished: z.boolean().default(false),
});

export type PageDraft = z.output<typeof pageSchema>;
export type SectionDraft = PageDraft["sections"][number];
export type Localized = SectionDraft["title"];

export const newSection = (type: SectionType): SectionDraft =>
  sectionSchema.parse({ type });

/** Empty text is left out; Arabic alone is an error the user must fix. */
function pack(value: Localized, where: string) {
  const en = value.en.trim();
  const ar = value.ar.trim();
  if (!en && ar) throw new Error(`${where}: add the English text too.`);
  return en ? { en, ...(ar && { ar }) } : undefined;
}

function packSection(section: SectionDraft, index: number) {
  const where = `Section ${index + 1} (${SECTION_LABELS[section.type]})`;
  const items = section.items.map((item) => {
    const title = pack(item.title, `${where} item`);
    if (!title) throw new Error(`${where}: each item needs an English title.`);
    const body = pack(item.body, `${where} item`);
    return { title, ...(body && { body }) };
  });
  const texts = Object.fromEntries(
    (["eyebrow", "title", "body", "buttonLabel"] as const).flatMap((key) => {
      const value = pack(section[key], where);
      return value ? [[key, value]] : [];
    }),
  );
  return {
    type: section.type,
    visible: section.visible,
    ...texts,
    image: section.image,
    buttonHref: section.buttonHref.trim(),
    items,
  };
}

/** Converts the edited page to the API request. Throws a readable error. */
export function toPayload(page: PageDraft) {
  const title = pack(page.title, "Page title");
  if (!title) throw new Error("The page needs an English title.");
  return {
    title,
    sections: page.sections.map(packSection),
    // null clears a previously saved value.
    seoTitle: pack(page.seoTitle, "Search title") ?? null,
    seoDescription: pack(page.seoDescription, "Search description") ?? null,
    isPublished: page.isPublished,
  };
}
