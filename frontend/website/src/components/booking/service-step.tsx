"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import { PriceTag } from "@/components/ui/price-tag";
import { cn } from "@/lib/utils";
import type { Service } from "@/shared";
import { Choice, Step } from "./parts";

// Tab keys that are not category names.
const ALL = "\u0000all";
const FEATURED = "\u0000featured";
const OFFERS = "\u0000offers";
const OTHER = "\u0000other";

interface ServiceStepProps {
  readonly services: readonly Service[];
  readonly selected: Service | null;
  readonly onSelect: (service: Service) => void;
}

/** Once a service is chosen the list folds into one line, so the next step is in view. */
export function ServiceStep(props: ServiceStepProps) {
  const t = useTranslations();
  const [editing, setEditing] = useState(false);
  const [tab, setTab] = useState<string>(ALL);
  const [search, setSearch] = useState("");
  const { selected } = props;

  const categories = [
    ...new Set(props.services.map((s) => s.category ?? OTHER)),
  ];
  const tabs = [
    ALL,
    ...(props.services.some((s) => s.featured) ? [FEATURED] : []),
    ...(props.services.some((s) => s.originalPrice != null) ? [OFFERS] : []),
    ...(categories.length > 1 ? categories : []),
  ];
  const tabLabel = (key: string) =>
    key === ALL
      ? t("booking.all")
      : key === FEATURED
        ? `★ ${t("services.featured")}`
        : key === OFFERS
          ? t("booking.offers")
          : key === OTHER
            ? t("booking.other")
            : key;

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
              <PriceTag
                price={selected.price}
                originalPrice={selected.originalPrice}
              />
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

  const visible = props.services.filter((service) => {
    const term = search.trim().toLowerCase();
    if (term && !service.name.toLowerCase().includes(term)) return false;
    if (tab === FEATURED) return service.featured;
    if (tab === OFFERS) return service.originalPrice != null;
    if (tab !== ALL) return (service.category ?? OTHER) === tab;
    return true;
  });
  // In "All", services are listed under their category's heading.
  const groups =
    tab === ALL && categories.length > 1
      ? categories
          .map((name) => ({
            name,
            items: visible.filter((s) => (s.category ?? OTHER) === name),
          }))
          .filter((group) => group.items.length > 0)
      : [{ name: "", items: visible }];

  const choice = (service: Service) => (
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
          {service.featured && (
            <span className="ms-2 text-xs font-semibold text-rose-dark">
              ★ {t("services.featured")}
            </span>
          )}
        </span>
        <span className="block text-sm text-ink-soft">
          {t("services.minutes", { count: service.durationMinutes })}
        </span>
      </span>
      <PriceTag
        price={service.price}
        originalPrice={service.originalPrice}
        className="font-display shrink-0 justify-end text-xl text-rose-dark"
      />
    </Choice>
  );

  return (
    <Step title={t("booking.chooseService")}>
      {tabs.length > 2 && (
        <div
          role="tablist"
          aria-label={t("booking.categories")}
          className="-mx-4 mb-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none]"
        >
          {tabs.map((key) => (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={tab === key}
              onClick={() => setTab(key)}
              className={cn(
                "min-h-10 shrink-0 rounded-full px-4 text-sm font-semibold transition",
                tab === key
                  ? "bg-rose-dark text-white"
                  : "bg-sand text-ink hover:bg-blush",
              )}
            >
              {tabLabel(key)}
            </button>
          ))}
        </div>
      )}
      {props.services.length > 8 && (
        <label className="mb-4 block">
          <span className="sr-only">{t("booking.search")}</span>
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t("booking.search")}
            className="min-h-11 w-full rounded-full border-2 border-sand bg-white px-5 focus:border-rose-dark focus:outline-none"
          />
        </label>
      )}
      <div
        role={tabs.length > 2 ? "tabpanel" : undefined}
        className="grid gap-6"
      >
        {visible.length === 0 && (
          <p className="text-ink-soft">{t("booking.noMatch")}</p>
        )}
        {groups.map((group) => (
          <section key={group.name || "all"}>
            {group.name && (
              <h3 className="mb-3 text-sm font-semibold tracking-wide text-ink-soft uppercase">
                {group.name === OTHER ? t("booking.other") : group.name}
              </h3>
            )}
            <div className="grid gap-3 sm:grid-cols-2">
              {group.items.map(choice)}
            </div>
          </section>
        ))}
      </div>
    </Step>
  );
}
