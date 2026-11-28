"use client";

import { useLocale, useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";

export function LanguageSwitch() {
  const t = useTranslations("nav");
  const pathname = usePathname();
  const other = useLocale() === "ar" ? "en" : "ar";

  return (
    <Link
      href={pathname}
      locale={other}
      lang={other}
      hrefLang={other}
      className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-full px-3 text-sm hover:bg-sand"
    >
      {t("switchLanguage")}
    </Link>
  );
}
