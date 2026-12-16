import type { Metadata, Viewport } from "next";
import { Inter, Playfair_Display, Tajawal } from "next/font/google";
import { NextIntlClientProvider } from "next-intl";
import { getTranslations } from "next-intl/server";
import type { CSSProperties, ReactNode } from "react";
import { ChatWidget } from "@/components/chat/chat-widget";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { routing } from "@/i18n/routing";
import { config } from "@/lib/config";
import { type LocaleParams, resolveLocale } from "@/lib/locale";
import { getSite } from "@/services/content";
import { themeFor, themeVariables } from "@/shared";
import "../globals.css";

const latin = Inter({ subsets: ["latin"], variable: "--font-latin" });
const latinDisplay = Playfair_Display({
  subsets: ["latin"],
  variable: "--font-latin-display",
});
const arabic = Tajawal({
  subsets: ["arabic"],
  weight: ["400", "700"],
  variable: "--font-arabic",
  preload: false,
});

export const metadata: Metadata = { metadataBase: new URL(config.siteUrl) };
export async function generateViewport({
  params,
}: LocaleParams): Promise<Viewport> {
  const site = await getSite(await resolveLocale(params));
  return { themeColor: themeFor(site?.theme).colors.cream };
}

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

interface LocaleLayoutProps extends LocaleParams {
  readonly children: ReactNode;
}

export default async function LocaleLayout({
  children,
  params,
}: LocaleLayoutProps) {
  const locale = await resolveLocale(params);
  const [t, site] = await Promise.all([
    getTranslations("common"),
    getSite(locale),
  ]);

  return (
    <html
      lang={locale}
      dir={locale === "ar" ? "rtl" : "ltr"}
      data-scroll-behavior="smooth"
      // The salon's color preset replaces the default design tokens.
      style={themeVariables(site?.theme) as CSSProperties}
      className={`${latin.variable} ${latinDisplay.variable} ${arabic.variable}`}
    >
      <body className="flex min-h-screen flex-col font-sans antialiased">
        <NextIntlClientProvider>
          <a
            href="#main-content"
            className="sr-only focus:not-sr-only focus:absolute focus:start-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-white focus:px-4 focus:py-3"
          >
            {t("skip")}
          </a>
          <SiteHeader
            logo={site?.logo}
            openingHours={site?.openingHours ?? []}
            holidays={site?.holidays ?? []}
          />
          <main id="main-content" className="flex-1">
            {children}
          </main>
          <SiteFooter />
          <ChatWidget apiUrl={config.apiUrl} />
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
