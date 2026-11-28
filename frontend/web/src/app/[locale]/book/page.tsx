import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { buttonStyles } from "@/components/ui/button-styles";
import { config } from "@/lib/config";
import { type LocaleParams, resolveLocale } from "@/lib/locale";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata({
  params,
}: LocaleParams): Promise<Metadata> {
  const locale = await resolveLocale(params);
  const t = await getTranslations({ locale });

  return pageMetadata({
    locale,
    path: "/book",
    title: `${t("book.title")} | ${t("common.brand")}`,
    description: t("meta.description"),
    siteName: t("common.brand"),
    index: false,
  });
}

// TODO: replace with the booking flow once the booking API exists.
export default async function BookPage({ params }: LocaleParams) {
  await resolveLocale(params);
  const t = await getTranslations("book");

  return (
    <div className="animate-rise mx-auto max-w-xl px-4 py-16 text-center md:py-24">
      <h1 className="font-display text-4xl text-rose-deep">{t("title")}</h1>
      <p className="mt-4 text-ink-soft">{t("text")}</p>
      <a
        href={config.legacyBookingUrl}
        className={buttonStyles("primary", "mt-8")}
      >
        {t("open")}
      </a>
    </div>
  );
}
