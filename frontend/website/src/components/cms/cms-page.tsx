import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { pageMetadata } from "@/lib/seo";
import { getPage, getSectionData } from "@/services/content";
import type { Locale } from "@/shared";
import { PageSections } from "./page-sections";

/** Search and sharing details of a CMS page; "home" lives at the site root. */
export async function cmsMetadata(
  slug: string,
  locale: Locale,
): Promise<Metadata> {
  const [t, page] = await Promise.all([
    getTranslations({ locale }),
    // Without the API, the page still gets the general title and description.
    getPage(slug, locale).catch(() => null),
  ]);
  const brand = t("common.brand");
  const fallback =
    slug === "home" || !page ? t("meta.title") : `${page.title} | ${brand}`;

  return pageMetadata({
    locale,
    path: slug === "home" ? "" : `/${slug}`,
    title: page?.seoTitle || fallback,
    description: page?.seoDescription || t("meta.description"),
    siteName: brand,
  });
}

/**
 * The content of a published CMS page, or a friendly notice when it does not
 * exist. If the API cannot answer, getPage throws: a page being rebuilt then
 * keeps its last good version, and a first visit shows the error page.
 */
export async function CmsPage({
  slug,
  locale,
}: {
  readonly slug: string;
  readonly locale: Locale;
}) {
  const [t, page, data] = await Promise.all([
    getTranslations("content"),
    getPage(slug, locale),
    getSectionData(locale),
  ]);

  if (!page) {
    return (
      <div role="alert" className="mx-auto max-w-xl px-4 py-24 text-center">
        <p>{t("unavailable")}</p>
      </div>
    );
  }
  return <PageSections sections={page.sections} data={data} />;
}
