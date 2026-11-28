import { useLocale, useTranslations } from "next-intl";
import { buttonStyles } from "@/components/ui/button-styles";
import { Link } from "@/i18n/navigation";
import { formatPrice, type Locale } from "@/shared";
import type { Section, ServiceCard, TeamCard } from "@/shared/content";
import { Block } from "./block";
import { CmsImage } from "./cms-image";

interface ListProps<T> {
  readonly section: Section;
  readonly items: readonly T[];
}

export function ServicesSection({ section, items }: ListProps<ServiceCard>) {
  const t = useTranslations();
  const locale = useLocale() as Locale; // the layout allows only known locales

  return (
    <Block section={section} id="services">
      <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((service) => (
          <li
            key={service.id}
            className="group flex flex-col overflow-hidden rounded-3xl bg-white shadow-sm transition duration-300 ease-out hover:-translate-y-1 hover:shadow-lg"
          >
            {service.image && (
              <div className="relative aspect-3/2 overflow-hidden">
                <CmsImage
                  file={service.image}
                  alt=""
                  sizes="(min-width: 1024px) 360px, (min-width: 640px) 50vw, 100vw"
                  className="transition-transform duration-400 ease-out group-hover:scale-105"
                />
              </div>
            )}
            <div className="flex flex-1 flex-col p-5">
              <div className="flex items-baseline justify-between gap-3">
                <h3 className="font-display text-xl">
                  <bdi>{service.name}</bdi>
                </h3>
                <bdi className="font-semibold text-rose-dark">
                  {formatPrice(service.price, locale)}
                </bdi>
              </div>
              <p className="mt-1 text-sm text-ink-soft">
                {t("services.minutes", { count: service.durationMinutes })}
              </p>
              <p className="mt-2 flex-1 text-sm text-ink-soft">
                {service.description}
              </p>
              <Link
                href={`/book?service=${service.id}`}
                aria-label={`${t("common.bookNow")}: ${service.name}`}
                className={buttonStyles("outline", "mt-4")}
              >
                {t("common.bookNow")}
              </Link>
            </div>
          </li>
        ))}
      </ul>
    </Block>
  );
}

export function TeamSection({ section, items }: ListProps<TeamCard>) {
  return (
    <Block section={section} id="team" tinted>
      <ul className="grid grid-cols-2 gap-4 lg:grid-cols-3">
        {items.map((member) => (
          <li key={member.id} className="rounded-3xl bg-white p-5 text-center">
            <span className="font-display relative mx-auto flex h-20 w-20 items-center justify-center overflow-hidden rounded-full bg-blush text-3xl text-rose-deep">
              {member.image ? (
                <CmsImage file={member.image} alt="" sizes="80px" />
              ) : (
                <span aria-hidden="true">{member.name.charAt(0)}</span>
              )}
            </span>
            <h3 className="mt-3 font-semibold">
              <bdi>{member.name}</bdi>
            </h3>
            <p className="text-sm text-ink-soft">
              <bdi>{member.role}</bdi>
            </p>
          </li>
        ))}
      </ul>
    </Block>
  );
}
