import { formatPrice, type Locale, type Service } from "@salon/shared";
import { useTranslations } from "next-intl";
import { buttonStyles } from "@/components/ui/button-styles";
import { Section } from "@/components/ui/section";

interface ServiceListProps {
  readonly locale: Locale;
  readonly services: readonly Service[];
  readonly bookingUrl: string;
}

export function ServiceList({
  locale,
  services,
  bookingUrl,
}: ServiceListProps) {
  const t = useTranslations();

  return (
    <Section id="services" title={t("services.title")}>
      <ul className="grid gap-4 md:grid-cols-2">
        {services.map((service) => (
          <li
            key={service.id}
            className="flex items-center justify-between gap-4 rounded-3xl bg-white p-5 shadow-sm transition duration-300 ease-out hover:-translate-y-1 hover:shadow-md"
          >
            <div className="min-w-0">
              <h3 className="font-semibold">
                <bdi>{service.name}</bdi>
              </h3>
              <p className="text-sm text-ink-soft">
                {t("services.minutes", { count: service.durationMinutes })}
                {" · "}
                <bdi>{formatPrice(service.price, locale)}</bdi>
              </p>
            </div>
            {/* TODO: link to this site's booking flow once it exists. */}
            <a
              href={`${bookingUrl}?service=${service.id}`}
              aria-label={`${t("common.bookNow")}: ${service.name}`}
              className={buttonStyles("outline", "shrink-0")}
            >
              {t("common.bookNow")}
            </a>
          </li>
        ))}
      </ul>
    </Section>
  );
}
