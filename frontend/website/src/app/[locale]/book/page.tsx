import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { BookingFlow } from "@/components/booking/booking-flow";
import { GroupFlow } from "@/components/booking/group-flow";
import { config } from "@/lib/config";
import { type LocaleParams, resolveLocale } from "@/lib/locale";
import { pageMetadata } from "@/lib/seo";
import { getCatalog } from "@/services/catalog";

export async function generateMetadata({
  params,
}: LocaleParams): Promise<Metadata> {
  const locale = await resolveLocale(params);
  const t = await getTranslations({ locale });

  return pageMetadata({
    locale,
    path: "/book",
    title: `${t("booking.title")} | ${t("common.brand")}`,
    description: t("meta.description"),
    siteName: t("common.brand"),
    index: false,
  });
}

interface BookPageProps extends LocaleParams {
  readonly searchParams: Promise<{
    service?: string;
    start?: string;
    group?: string;
  }>;
}

export default async function BookPage({
  params,
  searchParams,
}: BookPageProps) {
  const locale = await resolveLocale(params);
  const [t, catalog, query] = await Promise.all([
    getTranslations("booking"),
    getCatalog(locale),
    searchParams,
  ]);

  return (
    <div className="mx-auto w-full max-w-2xl px-4 py-8 sm:px-6 md:py-16">
      <h1 className="font-display text-3xl text-rose-deep sm:text-4xl">
        {t("title")}
      </h1>
      {catalog?.services.length && query.group === "1" ? (
        <GroupFlow apiUrl={config.apiUrl} services={catalog.services} />
      ) : catalog?.services.length ? (
        <BookingFlow
          // A new link from the chat starts a fresh booking.
          key={`${query.service}-${query.start}`}
          apiUrl={config.apiUrl}
          services={catalog.services}
          initialServiceId={query.service ?? null}
          initialStart={query.start ?? null}
        />
      ) : (
        <p role="alert" className="mt-8 rounded-2xl bg-blush p-6">
          {t("unavailable")}
        </p>
      )}
    </div>
  );
}
