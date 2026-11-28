import { useTranslations } from "next-intl";
import { buttonStyles } from "@/components/ui/button-styles";
import { Link } from "@/i18n/navigation";

export function Hero() {
  const t = useTranslations();

  return (
    <section className="relative isolate overflow-hidden">
      {/* TODO: add the salon's own photo once supplied. */}
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 bg-linear-to-br from-cream via-sand to-blush"
      />
      <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 md:py-32">
        <p className="animate-rise text-sm font-semibold tracking-widest text-rose-dark uppercase">
          {t("hero.eyebrow")}
        </p>
        <h1 className="animate-rise font-display mt-4 max-w-3xl text-4xl leading-tight text-balance [animation-delay:80ms] sm:text-5xl md:text-6xl">
          {t("hero.title")}
        </h1>
        <p className="animate-rise mt-5 max-w-xl text-lg text-ink-soft [animation-delay:160ms]">
          {t("hero.text")}
        </p>
        <div className="animate-rise mt-8 flex flex-col gap-3 [animation-delay:240ms] sm:flex-row">
          <Link href="/book" className={buttonStyles("primary", "px-8")}>
            {t("common.bookNow")}
          </Link>
          <Link href="/#services" className={buttonStyles("outline", "px-8")}>
            {t("hero.seeServices")}
          </Link>
        </div>
      </div>
    </section>
  );
}
