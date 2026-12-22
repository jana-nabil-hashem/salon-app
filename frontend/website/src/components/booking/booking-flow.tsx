"use client";

import {
  QueryClient,
  QueryClientProvider,
  useQueryClient,
} from "@tanstack/react-query";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useReducer, useRef, useState } from "react";
import { buttonStyles } from "@/components/ui/button-styles";
import { cn } from "@/lib/utils";
import { fetchSlots, fetchStaff } from "@/services/booking-api";
import {
  BOOKING_WINDOW_DAYS,
  formatDate,
  formatPrice,
  formatTime,
  type Locale,
  SALON_TIME_ZONE,
  type Service,
  upcomingSalonDays,
} from "@/shared";
import {
  type BookingStep,
  bookingReducer,
  canContinue,
  initialState,
} from "./booking-state";
import { DetailsForm } from "./details-form";
import { GroupCard } from "./group-card";
import { ServiceStep } from "./service-step";
import { ANY_STAFF, StaffStep } from "./staff-step";
import { Success } from "./success";
import { TimeStep } from "./time-step";

interface BookingFlowProps {
  readonly apiUrl: string;
  readonly services: readonly Service[];
  readonly initialServiceId: string | null;
  /** A free time picked in the chat: the booking opens at the details step. */
  readonly initialStart: string | null;
}

const STEPS = 4;

/** Four steps, one at a time: services, stylist, day and time, details. */
/** The salon day ("YYYY-MM-DD") of a moment. */
const salonDay = (date: Date) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: SALON_TIME_ZONE }).format(date);

function Steps({
  apiUrl,
  services,
  initialServiceId,
  initialStart,
}: BookingFlowProps) {
  const t = useTranslations("booking");
  const tServices = useTranslations("services");
  const locale = useLocale() as Locale; // the layout allows only known locales
  const [state, dispatch] = useReducer(bookingReducer, initialState, (base) => {
    const first = services.find((item) => item.id === initialServiceId);
    if (!first) return base;
    const start = initialStart ? new Date(initialStart) : null;
    if (!start || Number.isNaN(start.getTime()) || start <= new Date())
      return { ...base, services: [first] };
    // Any stylist who is free then; the backend picks one when booking.
    return {
      ...base,
      services: [first],
      staff: { id: ANY_STAFF, name: t("anyStaff"), role: null, rating: null },
      date: salonDay(start),
      start: start.toISOString(),
      step: 4 as const,
    };
  });
  const { step, staff, date, start } = state;
  const chosen = state.services;
  const serviceIds = chosen.map((s) => s.id);
  const queryClient = useQueryClient();
  const idsKey = serviceIds.join(",");

  // Load the next step while the customer is still on this one, so the
  // stylists and free times are ready when she presses Continue.
  useEffect(() => {
    if (!idsKey) return;
    const timer = setTimeout(() => {
      queryClient.prefetchQuery({
        queryKey: ["staff", idsKey, locale],
        queryFn: () => fetchStaff(apiUrl, idsKey.split(","), locale),
        staleTime: 60_000,
      });
    }, 300);
    return () => clearTimeout(timer);
  }, [idsKey, locale, apiUrl, queryClient]);
  const staffId = staff?.id;
  useEffect(() => {
    if (!idsKey || !staffId) return;
    const days = date
      ? [date]
      : upcomingSalonDays(BOOKING_WINDOW_DAYS).slice(0, 3);
    for (const day of days) {
      queryClient.prefetchQuery({
        queryKey: ["slots", idsKey, staffId, day],
        queryFn: () =>
          fetchSlots(apiUrl, {
            serviceIds: idsKey.split(","),
            staffId,
            date: day,
          }),
        staleTime: 30_000,
      });
    }
  }, [idsKey, staffId, date, apiUrl, queryClient]);
  const top = useRef<HTMLDivElement>(null);
  const shownStep = useRef(step);

  // Each new step starts at the top of the page.
  useEffect(() => {
    if (shownStep.current === step) return;
    shownStep.current = step;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    top.current?.scrollIntoView({
      behavior: calm ? "auto" : "smooth",
      block: "start",
    });
  }, [step]);

  if (state.confirmation)
    return (
      <Success
        booking={state.confirmation}
        name={state.customerName}
        onAnother={() => dispatch({ type: "another" })}
      />
    );

  const go = (next: BookingStep) => dispatch({ type: "go", step: next });
  const total = chosen.reduce((sum, s) => sum + s.price, 0);
  const minutes = chosen.reduce((sum, s) => sum + s.durationMinutes, 0);
  const names = chosen.map((s) => s.name).join(" + ");

  const summary = (
    <dl className="grid gap-1">
      <div className="flex justify-between gap-3">
        <dt className="text-ink-soft">{t("services")}</dt>
        <dd className="text-end font-semibold">
          <bdi>{names}</bdi>
        </dd>
      </div>
      {staff && (
        <div className="flex justify-between gap-3">
          <dt className="text-ink-soft">{t("stylist")}</dt>
          <dd className="text-end font-semibold">
            <bdi>{staff.name}</bdi>
          </dd>
        </div>
      )}
      {start && (
        <div className="flex justify-between gap-3">
          <dt className="text-ink-soft">{t("when")}</dt>
          <dd className="text-end font-semibold">
            {formatDate(start, locale)} ·{" "}
            <bdi dir="ltr">{formatTime(start, locale)}</bdi>
          </dd>
        </div>
      )}
      <div className="flex justify-between gap-3 border-t border-white pt-1">
        <dt className="text-ink-soft">{t("total")}</dt>
        <dd className="text-end font-semibold">
          {formatPrice(total, locale)} ·{" "}
          {tServices("minutes", { count: minutes })}
        </dd>
      </div>
    </dl>
  );

  return (
    <div ref={top} className="scroll-mt-24 pb-32">
      <div className="mt-8 flex items-center justify-between gap-3">
        {step > 1 ? (
          <button
            type="button"
            onClick={() => go((step - 1) as BookingStep)}
            className="min-h-11 rounded-full px-3 text-sm font-semibold text-rose-dark hover:bg-blush"
          >
            <span aria-hidden="true" className="inline-block rtl:rotate-180">
              ←
            </span>{" "}
            {t("back")}
          </button>
        ) : (
          <span />
        )}
        <p className="text-sm text-ink-soft">
          {t("stepOf", { step, total: STEPS })}
        </p>
      </div>
      <div
        className="mt-3 grid grid-cols-4 gap-2"
        role="progressbar"
        aria-valuemin={1}
        aria-valuemax={STEPS}
        aria-valuenow={step}
        aria-label={t("stepOf", { step, total: STEPS })}
      >
        {[1, 2, 3, 4].map((n) => (
          <span
            key={n}
            className={cn(
              "h-1.5 rounded-full transition-colors",
              n <= step ? "bg-rose-dark" : "bg-sand",
            )}
          />
        ))}
      </div>

      {step === 1 && (
        <>
          {/* Near the top, so on a phone it is seen before the long list. */}
          <GroupCard />
          <ServiceStep
            services={services}
            selected={chosen}
            onToggle={(service) => dispatch({ type: "toggle", service })}
          />
        </>
      )}
      {(step === 2 || step === 3) && (
        <section
          aria-labelledby="chosen-services"
          className="animate-rise mt-8 rounded-2xl border-2 border-blush bg-white p-4"
        >
          <div className="flex items-center justify-between gap-3">
            <h2 id="chosen-services" className="font-semibold">
              {t("yourServices")}
            </h2>
            <button
              type="button"
              onClick={() => go(1)}
              className="min-h-11 rounded-full px-3 text-sm font-semibold text-rose-dark hover:bg-blush"
            >
              {t("change")}
            </button>
          </div>
          <ul className="mt-1 divide-y divide-sand">
            {chosen.map((service) => (
              <li
                key={service.id}
                className="flex items-baseline justify-between gap-3 py-2"
              >
                <span className="min-w-0">
                  <bdi className="font-semibold">{service.name}</bdi>
                  <span className="block text-sm text-ink-soft">
                    {tServices("minutes", {
                      count: service.durationMinutes,
                    })}
                  </span>
                </span>
                <span className="shrink-0 font-display text-lg text-rose-dark">
                  {formatPrice(service.price, locale)}
                </span>
              </li>
            ))}
          </ul>
          {staff && step === 3 && (
            <p className="mt-1 border-t border-sand pt-2 text-sm">
              <span className="text-ink-soft">{t("stylist")}: </span>
              <bdi className="font-semibold">{staff.name}</bdi>
            </p>
          )}
        </section>
      )}
      {step === 2 && (
        <StaffStep
          apiUrl={apiUrl}
          serviceIds={serviceIds}
          selected={staff}
          onSelect={(next) => dispatch({ type: "staff", staff: next })}
        />
      )}
      {step === 3 && staff && (
        <>
          {state.slotTaken && (
            <p role="alert" className="mt-6 rounded-2xl bg-blush p-4">
              {t("errors.taken")}
            </p>
          )}
          <TimeStep
            apiUrl={apiUrl}
            serviceIds={serviceIds}
            staffId={staff.id}
            date={date}
            start={start}
            onDate={(next) => dispatch({ type: "date", date: next })}
            onStart={(next) => dispatch({ type: "start", start: next })}
          />
        </>
      )}
      {step === 4 && staff && start && (
        <DetailsForm
          apiUrl={apiUrl}
          choice={{ serviceIds, staffId: staff.id, start }}
          summary={summary}
          contact={state.contact}
          onDone={(confirmation, customer) =>
            dispatch({
              type: "done",
              confirmation,
              name: customer.name,
              contact: { phone: customer.phone, email: customer.email },
              date: salonDay(new Date(confirmation.start)),
            })
          }
          onTaken={() => {
            dispatch({ type: "taken" });
            queryClient.invalidateQueries({ queryKey: ["slots"] });
          }}
        />
      )}

      {step < 4 && (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-sand bg-white/95 backdrop-blur">
          <div className="mx-auto flex w-full max-w-2xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
            <p className="min-w-0 text-sm" aria-live="polite">
              {chosen.length === 0 ? (
                <span className="text-ink-soft">{t("nothingYet")}</span>
              ) : (
                <>
                  <span className="block font-semibold">
                    {t("servicesCount", { count: chosen.length })} ·{" "}
                    {formatPrice(total, locale)}
                  </span>
                  <span className="block truncate text-rose-dark">
                    <bdi>{names}</bdi>
                  </span>
                  <span className="block truncate text-ink-soft">
                    {tServices("minutes", { count: minutes })}
                    {staff && step > 2 && (
                      <>
                        {" · "}
                        <bdi>{staff.name}</bdi>
                      </>
                    )}
                  </span>
                </>
              )}
            </p>
            <button
              type="button"
              disabled={!canContinue(state)}
              onClick={() => go((step + 1) as BookingStep)}
              className={buttonStyles(
                "primary",
                "shrink-0 disabled:cursor-not-allowed disabled:opacity-40",
              )}
            >
              {t("continue")}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export function BookingFlow(props: BookingFlowProps) {
  const [queryClient] = useState(
    () => new QueryClient({ defaultOptions: { queries: { retry: 1 } } }),
  );

  return (
    <QueryClientProvider client={queryClient}>
      <Steps {...props} />
    </QueryClientProvider>
  );
}
