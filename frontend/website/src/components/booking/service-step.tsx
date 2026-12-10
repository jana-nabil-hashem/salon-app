"use client";

import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { formatPrice, type Locale, type Service } from "@/shared";
import { Choice, Step } from "./parts";

interface ServiceStepProps {
  readonly services: readonly Service[];
  readonly selected: Service | null;
  readonly onSelect: (service: Service) => void;
}

/** Once a service is chosen the list folds into one line, so the next step is in view. */
export function ServiceStep(props: ServiceStepProps) {
  const t = useTranslations();
  const locale = useLocale() as Locale; // the layout allows only known locales
  const [editing, setEditing] = useState(false);
  const { selected } = props;

  if (selected && !editing) {
    return (
      <Step title={t("booking.chooseService")}>
        <div className="flex items-center justify-between gap-3 rounded-2xl border-2 border-rose-dark bg-blush p-4">
          <span className="min-w-0">
            <span className="block font-semibold">
              <bdi>{selected.name}</bdi>
            </span>
            <span className="block text-sm text-ink-soft">
              {t("services.minutes", { count: selected.durationMinutes })}
              {" · "}
              <bdi>{formatPrice(selected.price, locale)}</bdi>
            </span>
          </span>
          <button
            type="button"
            onClick={() => setEditing(true)}
            className="min-h-11 shrink-0 rounded-full px-4 text-sm font-semibold text-rose-dark underline-offset-4 hover:underline"
          >
            {t("booking.change")}
          </button>
        </div>
      </Step>
    );
  }

  return (
    <Step title={t("booking.chooseService")}>
      <div className="grid gap-3 sm:grid-cols-2">
        {props.services.map((service) => (
          <Choice
            key={service.id}
            selected={selected?.id === service.id}
            onSelect={() => {
              setEditing(false);
              props.onSelect(service);
            }}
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
