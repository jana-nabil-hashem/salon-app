import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { CmsPage, cmsMetadata } from "@/components/cms/cms-page";
import { StructuredData } from "@/components/cms/structured-data";
import { type LocaleParams, resolveLocale } from "@/lib/locale";

// Rebuilt often so CMS edits and API recovery show up quickly.
export const revalidate = 30;

export async function generateMetadata({
  params,
}: LocaleParams): Promise<Metadata> {
  return cmsMetadata("home", await resolveLocale(params));
}

export default async function HomePage({ params }: LocaleParams) {
  const locale = await resolveLocale(params);
  const t = await getTranslations();

  return (
    <>
      <StructuredData
        locale={locale}
        name={t("common.brand")}
        description={t("meta.description")}
      />
      <CmsPage slug="home" locale={locale} />
    </>
  );
}
