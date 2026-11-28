import type { Metadata } from "next";
import { CmsPage, cmsMetadata } from "@/components/cms/cms-page";
import { type LocaleParams, resolveLocale } from "@/lib/locale";

export const revalidate = 30;

export async function generateMetadata({
  params,
}: LocaleParams): Promise<Metadata> {
  return cmsMetadata("about", await resolveLocale(params));
}

export default async function AboutPage({ params }: LocaleParams) {
  return <CmsPage slug="about" locale={await resolveLocale(params)} />;
}
