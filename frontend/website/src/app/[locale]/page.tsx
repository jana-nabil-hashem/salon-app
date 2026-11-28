import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { BookingSteps } from "@/components/sections/booking-steps";
import { CallToAction } from "@/components/sections/call-to-action";
import { Hero } from "@/components/sections/hero";
import { OpeningHours } from "@/components/sections/opening-hours";
import { ServiceList } from "@/components/sections/service-list";
import { ServicesOverview } from "@/components/sections/services-overview";
import { StructuredData } from "@/components/sections/structured-data";
import { Team } from "@/components/sections/team";
import { Section } from "@/components/ui/section";
import { config } from "@/lib/config";
import { type LocaleParams, resolveLocale } from "@/lib/locale";
import { pageMetadata } from "@/lib/seo";
import { getCatalog } from "@/services/catalog";

// Rebuilt at most once a minute, so catalog changes and API recovery show up.
export const revalidate = 60;

export async function generateMetadata({
  params,
}: LocaleParams): Promise<Metadata> {
  const locale = await resolveLocale(params);
  const t = await getTranslations({ locale });

  return pageMetadata({
    locale,
    path: "",
    title: t("meta.title"),
    description: t("meta.description"),
    siteName: t("common.brand"),
  });
}

export default async function HomePage({ params }: LocaleParams) {
  const locale = await resolveLocale(params);
  const [t, catalog] = await Promise.all([getTranslations(), getCatalog()]);

  return (
    <>
      <StructuredData
        locale={locale}
        name={t("common.brand")}
        description={t("meta.description")}
      />
      <Hero />
      <Section id="about" title={t("about.title")}>
        <p className="max-w-2xl text-lg text-ink-soft">{t("about.text")}</p>
      </Section>
      {catalog?.services.length ? (
        <ServiceList
          locale={locale}
          services={catalog.services}
          bookingUrl={config.legacyBookingUrl}
        />
      ) : (
        <ServicesOverview />
      )}
      {catalog?.team.length ? <Team members={catalog.team} /> : null}
      <BookingSteps />
      <OpeningHours />
      <CallToAction />
    </>
  );
}
