import { useTranslations } from "next-intl";
import { buttonStyles } from "@/components/ui/button-styles";
import { Link } from "@/i18n/navigation";

export function CallToAction() {
  const t = useTranslations();

  return (
    <div className="reveal mx-auto w-full max-w-6xl px-4 pb-16 sm:px-6">
      <div className="rounded-3xl bg-rose-deep px-6 py-12 text-center text-white shadow-lg">
        <h2 className="font-display text-3xl md:text-4xl">{t("cta.title")}</h2>
        <p className="mt-3 text-blush">{t("cta.text")}</p>
        <Link href="/book" className={buttonStyles("light", "mt-6 px-8")}>
          {t("common.bookNow")}
        </Link>
      </div>
    </div>
  );
}
