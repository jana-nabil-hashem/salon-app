"use client";

import { useLocale, useTranslations } from "next-intl";
import { formatPrice, type Locale, type Service } from "@/shared";
import { Choice, Step } from "./parts";

interface ServiceStepProps {
  readonly services: readonly Service[];
  readonly selected: Service | null;
  readonly onSelect: (service: Service) => void;
}

export function ServiceStep(props: ServiceStepProps) {
  const t = useTranslations();
  const locale = useLocale() as Locale; // the layout allows only known locales

  return (
    <Step title={t("booking.chooseService")}>
      <div className="grid gap-3 sm:grid-cols-2">
        {props.services.map((service) => (
          <Choice
            key={service.id}
            selected={props.selected?.id === service.id}
            onSelect={() => props.onSelect(service)}
            className="flex items-center justify-between gap-3 p-4 text-start"
          >
            <span className="min-w-0">
              <span className="block font-semibold">
                <bdi>{service.name}</bdi>
              </span>
              <span className="block text-sm text-ink-soft">
                {t("services.minutes", { count: service.durationMinutes })}
              </span>
            </span>
            <bdi className="font-display text-xl text-rose-dark">
              {formatPrice(service.price, locale)}
            </bdi>
          </Choice>
        ))}
      </div>
    </Step>
  );
}
