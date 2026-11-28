import { DEFAULT_LOCALE, LOCALES, type Locale } from "@salon/shared";
import type { Metadata } from "next";
import { config } from "./config";

/** Builds the absolute URL of a page; `path` is "" for home or e.g. "/book". */
export function pageUrl(locale: Locale, path: string): string {
  return new URL(`/${locale}${path}`, config.siteUrl).toString();
}

/** Returns hreflang links for every language, plus the default. */
export function languageAlternates(path: string): Record<string, string> {
  return {
    ...Object.fromEntries(LOCALES.map((l) => [l, pageUrl(l, path)])),
    "x-default": pageUrl(DEFAULT_LOCALE, path),
  };
}

interface PageSeo {
  readonly locale: Locale;
  readonly path: string;
  readonly title: string;
  readonly description: string;
  readonly siteName: string;
  readonly index?: boolean;
}

/** Builds canonical, language, social and robots metadata for one page. */
export function pageMetadata(seo: PageSeo): Metadata {
  const { locale, path, title, description, siteName, index = true } = seo;
  const url = pageUrl(locale, path);
  const indexable = index && config.allowIndexing;

  return {
    title,
    description,
    alternates: { canonical: url, languages: languageAlternates(path) },
    openGraph: {
      title,
      description,
      url,
      siteName,
      type: "website",
      locale: locale === "ar" ? "ar_LB" : "en_US",
    },
    twitter: { card: "summary", title, description },
    robots: { index: indexable, follow: indexable },
  };
}
