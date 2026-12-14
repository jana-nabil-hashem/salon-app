import { useTranslations } from "next-intl";
import { buttonStyles } from "@/components/ui/button-styles";
import { NAV_ITEMS } from "@/constants/site";
import { Link } from "@/i18n/navigation";
import { LanguageSwitch } from "./language-switch";
import { MobileMenu } from "./mobile-menu";
import { type DayHours, OpenStatus } from "./open-status";

interface SiteHeaderProps {
  readonly openingHours: readonly DayHours[];
  readonly holidays: readonly string[];
}

export function SiteHeader({ openingHours, holidays }: SiteHeaderProps) {
  const t = useTranslations();

  return (
    <header className="sticky top-0 z-20 border-b border-sand bg-cream/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-4 py-3 sm:px-6">
        <Link
          href="/"
          className="font-display flex min-h-11 items-center text-xl text-rose-deep"
        >
          {t("common.brand")}
        </Link>
        <OpenStatus openingHours={openingHours} holidays={holidays} />
        <nav aria-label={t("nav.label")} className="hidden gap-1 md:flex">
          {NAV_ITEMS.map((item) => (
            <Link
              key={item.key}
              href={item.href}
              className="inline-flex min-h-11 items-center rounded-full px-3 text-sm hover:bg-sand"
            >
              {t(`nav.${item.key}`)}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-1">
          <LanguageSwitch />
          <Link
            href="/book"
            className={buttonStyles("primary", "hidden sm:inline-flex")}
          >
            {t("common.bookNow")}
          </Link>
          <MobileMenu />
        </div>
      </div>
    </header>
  );
}
