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

/**
 * Part of the website cache key. Vercel keeps saved API answers across
 * deployments; changing this value makes every page ask the API afresh,
 * for example after refused answers were saved.
 */
export const CACHE_KEY = { "x-cache-version": "2" } as const;

/** Thrown when the API could not answer, as opposed to "no such content". */
export class ContentUnavailableError extends Error {}

/**
 * Reads CMS content, refreshed every 30 seconds. Returns null when the content
 * does not exist. When the API cannot answer (asleep, refused, timed out), it
 * returns null too, unless `strict` is set: then it throws, so a page being
 * rebuilt keeps its last good version instead of saving an error page.
 */
async function read<T>(
  path: string,
  locale: Locale,
  schema: z.ZodType<T>,
  strict = false,
): Promise<T | null> {
  let response: Response;
  try {
    response = await fetch(`${config.apiUrl}/api/v1/${path}?lang=${locale}`, {
      headers: CACHE_KEY,
      next: { revalidate: 30 },
      signal: AbortSignal.timeout(5000),
    });
  } catch (error) {
    if (strict) throw new ContentUnavailableError(path, { cause: error });
    return null;
  }
  if (response.status === 404) return null;
  try {
    if (!response.ok) throw new Error(`API answered ${response.status}`);
    const body = z.object({ data: z.unknown() }).parse(await response.json());
    return schema.parse(body.data);
  } catch (error) {
    // The page shows a friendly message; the backend logs API errors.
    if (strict) throw new ContentUnavailableError(path, { cause: error });
    return null;
  }
}

export const getPage = (slug: string, locale: Locale) =>
  read(`pages/${slug}`, locale, pageSchema, true);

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
