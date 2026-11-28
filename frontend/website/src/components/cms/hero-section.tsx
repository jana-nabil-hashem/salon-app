import { useTranslations } from "next-intl";
import { buttonStyles } from "@/components/ui/button-styles";
import { Link } from "@/i18n/navigation";
import type { Section } from "@/shared/content";
import { CmsButton } from "./cms-button";
import { CmsImage } from "./cms-image";

export function HeroSection({ section }: { readonly section: Section }) {
  const t = useTranslations("hero");

  return (
    <section className="bg-linear-to-br from-cream via-sand to-blush">
      <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-12 sm:px-6 md:py-20 lg:grid-cols-2">
        <div>
          <p className="animate-rise text-sm font-semibold tracking-widest text-rose-dark uppercase">
            {section.eyebrow}
          </p>
          <h1 className="animate-rise font-display mt-4 text-4xl leading-tight text-balance [animation-delay:80ms] sm:text-5xl md:text-6xl">
            {section.title}
          </h1>
          <p className="animate-rise mt-5 max-w-xl text-lg text-ink-soft [animation-delay:160ms]">
            {section.body}
          </p>
          <div className="animate-rise mt-8 flex flex-col gap-3 [animation-delay:240ms] sm:flex-row">
            <CmsButton section={section} />
            <Link href="/#services" className={buttonStyles("outline", "px-8")}>
              {t("seeServices")}
            </Link>
          </div>
        </div>
        {section.image && (
          <div className="animate-rise relative aspect-4/3 overflow-hidden rounded-t-[8rem] rounded-b-3xl shadow-lg [animation-delay:160ms] lg:aspect-4/5">
            <CmsImage
              file={section.image}
              alt=""
              sizes="(min-width: 1024px) 560px, 100vw"
              eager
            />
          </div>
        )}
      </div>
    </section>
  );
}
