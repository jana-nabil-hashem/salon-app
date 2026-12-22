"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import { CategoryIcon } from "@/components/ui/category-icon";
import { PriceTag } from "@/components/ui/price-tag";
import { cn } from "@/lib/utils";
import type { Service } from "@/shared";
import { MAX_SERVICES } from "./booking-state";
import { Step } from "./parts";

// Tab keys that are not category names.
const ALL = "\u0000all";
const OFFERS = "\u0000offers";
const OTHER = "\u0000other";

interface ServiceStepProps {
  readonly services: readonly Service[];
  readonly selected: readonly Service[];
  readonly onToggle: (service: Service) => void;
}

/** Each service has a + button; several can be added to one booking. */
export function ServiceStep(props: ServiceStepProps) {
  const t = useTranslations();
  const [tab, setTab] = useState<string>(ALL);
  const [search, setSearch] = useState("");
  // Services whose details are open; several can be open to compare them.
  const [opened, setOpened] = useState<ReadonlySet<string>>(new Set());
  const toggleDetails = (id: string) =>
    setOpened((now) => {
      const next = new Set(now);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  const chosen = new Set(props.selected.map((s) => s.id));

  const categories = [
    ...new Set(props.services.map((s) => s.category ?? OTHER)),
  ];
  const tabs = [
    ALL,
    ...(props.services.some((s) => s.originalPrice != null) ? [OFFERS] : []),
    ...(categories.length > 1 ? categories : []),
  ];
  const tabLabel = (key: string) =>
    key === ALL
      ? t("booking.all")
      : key === OFFERS
        ? t("booking.offers")
        : key === OTHER
          ? t("booking.other")
          : key;

  const visible = props.services.filter((service) => {
    const term = search.trim().toLowerCase();
    if (term && !service.name.toLowerCase().includes(term)) return false;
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

  const row = (service: Service) => {
    const added = chosen.has(service.id);
    const full = !added && props.selected.length >= MAX_SERVICES;
    const open = opened.has(service.id);
    const detailsId = `service-details-${service.id}`;
    const summary = (
      <>
        <span className="block font-semibold">
          <bdi>{service.name}</bdi>
        </span>
        <span className="block text-sm text-ink-soft">
          {t("services.minutes", { count: service.durationMinutes })}
        </span>
        <PriceTag
          price={service.price}
          originalPrice={service.originalPrice}
          className="font-display mt-1 text-lg text-rose-dark"
        />
      </>
    );
    return (
      <div
        key={service.id}
        className={cn(
          "self-start rounded-2xl border-2 p-4 transition duration-200 ease-out",
          added ? "border-rose-dark bg-blush" : "border-transparent bg-sand",
        )}
      >
        <div className="flex items-center justify-between gap-3">
          {service.description ? (
            <button
              type="button"
              aria-expanded={open}
              aria-controls={detailsId}
              onClick={() => toggleDetails(service.id)}
              className="group min-w-0 flex-1 cursor-pointer rounded-xl text-start"
            >
              {summary}
              <span className="mt-2 flex w-fit items-center gap-1 text-sm font-semibold text-rose-dark underline-offset-4 group-hover:underline">
                {t("booking.details")}
                <svg
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  className={cn(
                    "size-4 transition-transform duration-200",
                    open && "rotate-180",
                  )}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="m6 9 6 6 6-6" />
                </svg>
              </span>
            </button>
          ) : (
            <span className="min-w-0 flex-1">{summary}</span>
          )}
          <button
            type="button"
            aria-pressed={added}
            disabled={full}
            onClick={() => props.onToggle(service)}
            aria-label={`${added ? t("booking.remove") : t("booking.add")}: ${service.name}`}
            className={cn(
              "flex min-h-11 shrink-0 items-center gap-1 rounded-full px-4 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-40",
              added
                ? "bg-rose-dark text-white"
                : "border-2 border-rose-dark bg-white text-rose-dark hover:bg-blush",
            )}
          >
            <span aria-hidden="true" className="text-lg leading-none">
              {added ? "✓" : "+"}
            </span>
            {added ? t("booking.added") : t("booking.add")}
          </button>
        </div>
        {service.description && open && (
          <p
            id={detailsId}
            className="mt-3 border-t border-ink/10 pt-3 text-sm leading-relaxed text-ink-soft"
          >
            <bdi>{service.description}</bdi>
          </p>
        )}
      </div>
    );
  };

  return (
    <Step title={t("booking.chooseService")}>
      <p className="-mt-2 mb-4 text-sm text-ink-soft">
        {t("booking.addHint", { max: MAX_SERVICES })}
      </p>
      {tabs.length > 2 && (
        <div
          role="tablist"
          aria-label={t("booking.categories")}
          className="-mx-4 mb-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0"
        >
          {tabs.map((key) => (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={tab === key}
              onClick={() => setTab(key)}
              className={cn(
                "flex min-h-10 shrink-0 items-center gap-2 rounded-full px-4 text-sm font-semibold transition",
                key !== ALL && key !== OFFERS && "ps-1.5",
                tab === key
                  ? "bg-rose-dark text-white"
                  : "bg-sand text-ink hover:bg-blush",
              )}
            >
              {key !== ALL && key !== OFFERS && (
                <CategoryIcon
                  category={key === OTHER ? "" : key}
                  className={cn(
                    "size-7",
                    tab === key &&
                      "bg-none bg-white/20 text-white ring-white/30",
                  )}
                />
              )}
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
              <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold tracking-wide text-ink-soft uppercase">
                <CategoryIcon
                  category={group.name === OTHER ? "" : group.name}
                />
                {group.name === OTHER ? t("booking.other") : group.name}
              </h3>
            )}
            <div className="grid gap-3 sm:grid-cols-2">
              {group.items.map(row)}
            </div>
          </section>
        ))}
      </div>
    </Step>
  );
}
