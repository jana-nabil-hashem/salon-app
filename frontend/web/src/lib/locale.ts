import type { Locale } from "@salon/shared";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import { routing } from "@/i18n/routing";

export interface LocaleParams {
  readonly params: Promise<{ locale: string }>;
}

/** Validates the URL language, enables static rendering and returns it. */
export async function resolveLocale(
  params: LocaleParams["params"],
): Promise<Locale> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  return locale;
}
