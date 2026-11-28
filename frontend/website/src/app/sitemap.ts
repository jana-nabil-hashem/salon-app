import type { MetadataRoute } from "next";
import { languageAlternates, pageUrl } from "@/lib/seo";
import { LOCALES } from "@/shared";

// Only indexable pages belong here.
const PATHS = ["", "/about"];

export default function sitemap(): MetadataRoute.Sitemap {
  return PATHS.flatMap((path) =>
    LOCALES.map((locale) => ({
      url: pageUrl(locale, path),
      alternates: { languages: languageAlternates(path) },
    })),
  );
}
