import { useTranslations } from "next-intl";
import { buttonStyles } from "@/components/ui/button-styles";
import { Link } from "@/i18n/navigation";

export function SiteFooter() {
  const t = useTranslations("common");

  return (
    <>
      <footer className="border-t border-sand px-4 py-8 text-center text-sm text-ink-soft">
        {t("brand")} · {t("location")}
      </footer>
      {/* Sticky, not fixed: it takes its own space and never covers content. */}
      <div className="sticky bottom-0 z-10 border-t border-sand bg-cream/95 p-3 backdrop-blur sm:hidden">
        <Link href="/book" className={buttonStyles("primary", "w-full")}>
          {t("bookNow")}
        </Link>
      </div>
    </>
  );
}
