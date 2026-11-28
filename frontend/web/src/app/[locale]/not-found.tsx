import { useTranslations } from "next-intl";
import { buttonStyles } from "@/components/ui/button-styles";
import { Link } from "@/i18n/navigation";

export default function NotFound() {
  const t = useTranslations("notFound");

  return (
    <div className="mx-auto max-w-xl px-4 py-24 text-center">
      <h1 className="font-display text-4xl text-rose-deep">{t("title")}</h1>
      <p className="mt-4 text-ink-soft">{t("text")}</p>
      <Link href="/" className={buttonStyles("primary", "mt-8")}>
        {t("home")}
      </Link>
    </div>
  );
}
