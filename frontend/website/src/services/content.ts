import { z } from "zod";
import { config } from "@/lib/config";
import type { Locale } from "@/shared";
import {
  faqListSchema,
  galleryListSchema,
  pageSchema,
  serviceListSchema,
  siteSchema,
  teamListSchema,
  testimonialListSchema,
} from "@/shared/content";

/** Reads CMS content, refreshed every 30 seconds; null if unavailable. */
async function read<T>(
  path: string,
  locale: Locale,
  schema: z.ZodType<T>,
): Promise<T | null> {
  try {
    const response = await fetch(
      `${config.apiUrl}/api/v1/${path}?lang=${locale}`,
      { next: { revalidate: 30 }, signal: AbortSignal.timeout(5000) },
    );
    if (!response.ok) return null;
    const body = z.object({ data: z.unknown() }).parse(await response.json());
    return schema.parse(body.data);
  } catch {
    // The page shows a friendly message; the backend logs API errors.
    return null;
  }
}

export const getPage = (slug: string, locale: Locale) =>
  read(`pages/${slug}`, locale, pageSchema);

export const getSite = (locale: Locale) => read("site", locale, siteSchema);

/** Everything the page sections may list. Missing lists are empty. */
export async function getSectionData(locale: Locale) {
  const [site, services, team, gallery, testimonials, faqs] = await Promise.all(
    [
      getSite(locale),
      read("services", locale, serviceListSchema),
      read("team", locale, teamListSchema),
      read("gallery", locale, galleryListSchema),
      read("testimonials", locale, testimonialListSchema),
      read("faqs", locale, faqListSchema),
    ],
  );
  return {
    openingHours: site?.openingHours ?? [],
    highlights: site?.highlights ?? [],
    services: services ?? [],
    team: team ?? [],
    gallery: gallery ?? [],
    testimonials: testimonials ?? [],
    faqs: faqs ?? [],
  };
}

export type SectionData = Awaited<ReturnType<typeof getSectionData>>;
