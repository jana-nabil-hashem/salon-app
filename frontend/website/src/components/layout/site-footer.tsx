import { useTranslations } from "next-intl";
import { MobileBookBar } from "./mobile-book-bar";

export function SiteFooter() {
  const t = useTranslations("common");

  return (
    <>
      <footer className="border-t border-sand px-4 py-8 text-center text-sm text-ink-soft">
        {t("brand")} · {t("location")}
      </footer>
      <MobileBookBar />
    </>
  );
}
