import { LOCALES } from "@salon/shared";
import type { MetadataRoute } from "next";
import { languageAlternates, pageUrl } from "@/lib/seo";

// Only indexable pages belong here.
const PATHS = [""];

export default function sitemap(): MetadataRoute.Sitemap {
  return PATHS.flatMap((path) =>
    LOCALES.map((locale) => ({
      url: pageUrl(locale, path),
      alternates: { languages: languageAlternates(path) },
    })),
  );
}
