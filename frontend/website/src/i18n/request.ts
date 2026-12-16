import { hasLocale } from "next-intl";
import { getRequestConfig } from "next-intl/server";
import { getSite } from "@/services/content";
import type { Locale } from "@/shared";
import { routing } from "./routing";

/** The words in messages/*.json that each salon replaces with its own. */
const DEFAULTS: Record<Locale, { name: string; place: string }> = {
  en: { name: "Salon Jana", place: "Tripoli, Lebanon" },
  ar: { name: "صالون جنى", place: "طرابلس، لبنان" },
};

/** Puts the salon's own name and address, from its settings, in the texts. */
async function brandMessages(locale: Locale, messages: object) {
  const site = await getSite(locale);
  const name = site?.salonName?.trim();
  const place = site?.contact?.address?.trim();
  let json = JSON.stringify(messages);
  // JSON.stringify(...).slice(1, -1) escapes quotes inside the new value.
  const swap = (from: string, to: string | undefined) => {
    if (to && to !== from) {
      json = json.split(from).join(JSON.stringify(to).slice(1, -1));
    }
  };
  swap(DEFAULTS[locale].name, name);
  swap(DEFAULTS[locale].place, place);
  return JSON.parse(json);
}

export default getRequestConfig(async ({ requestLocale }) => {
  const requested = await requestLocale;
  const locale = hasLocale(routing.locales, requested)
    ? requested
    : routing.defaultLocale;
  const messages = (await import(`../../messages/${locale}.json`)).default;

  return { locale, messages: await brandMessages(locale, messages) };
});
