"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { buttonStyles } from "@/components/ui/button-styles";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { fetchGroupSlots, type GroupGuest } from "@/services/booking-api";
import {
  formatPrice,
  type GroupConfirmation,
  type Locale,
  MAX_GUESTS,
  type Service,
  type StaffMember,
} from "@/shared";
import { MAX_SERVICES } from "./booking-state";
import { GroupDetails } from "./group-details";
import { GroupSuccess } from "./group-success";
import { ServiceStep } from "./service-step";
import { StaffStep } from "./staff-step";
import { TimeStep } from "./time-step";

interface GroupFlowProps {
  readonly apiUrl: string;
  readonly services: readonly Service[];
}

interface Guest {
  readonly key: number;
  readonly services: readonly Service[];
  readonly staff: StaffMember | null;
}

/** Where the customer is: the guest list, one guest's choices, or after. */
type Stage =
  | { readonly kind: "guests" }
  | { readonly kind: "services"; readonly index: number }
  | { readonly kind: "staff"; readonly index: number }
  | { readonly kind: "time" }
  | { readonly kind: "details" };

const STEP_OF: Record<Stage["kind"], number> = {
  guests: 1,
  services: 1,
  staff: 1,
  time: 2,
  details: 3,
};
const STEPS = 3;

const complete = (guest: Guest) =>
  guest.services.length > 0 && guest.staff !== null;
const priceOf = (guest: Guest) =>
  guest.services.reduce((sum, service) => sum + service.price, 0);

function GroupSteps({ apiUrl, services }: GroupFlowProps) {
  const t = useTranslations("booking");
  const tg = useTranslations("group");
  const locale = useLocale() as Locale; // the layout allows only known locales
  const nextKey = useRef(2);
  const [guests, setGuests] = useState<readonly Guest[]>([
    { key: 0, services: [], staff: null },
    { key: 1, services: [], staff: null },
  ]);
  const [stage, setStage] = useState<Stage>({ kind: "guests" });
  const [date, setDate] = useState<string | null>(null);
  const [start, setStart] = useState<string | null>(null);
  const [taken, setTaken] = useState(false);
  const [done, setDone] = useState<GroupConfirmation | null>(null);
  // Set when Continue is pressed before everyone has chosen.
  const [nudge, setNudge] = useState(false);
  const top = useRef<HTMLDivElement>(null);

  // Each new screen starts at the top of the page.
  // biome-ignore lint/correctness/useExhaustiveDependencies: runs on each screen change
  useEffect(() => {
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    top.current?.scrollIntoView({
      behavior: calm ? "auto" : "smooth",
      block: "start",
    });
  }, [stage, done]);

  if (done) return <GroupSuccess group={done} />;

  const label = (index: number) =>
    index === 0 ? tg("you") : tg("guest", { number: index + 1 });
  const total = guests.reduce((sum, guest) => sum + priceOf(guest), 0);
  const ready = guests.every(complete);
  const missing = guests.flatMap((guest, index) =>
    complete(guest) ? [] : [index],
  );
  const payload: GroupGuest[] = guests.map((guest) => ({
    serviceIds: guest.services.map((service) => service.id),
    staffId: guest.staff?.id ?? "",
  }));
  // Any change to the guests means a new search for a time.
  const update = (index: number, change: Partial<Guest>) => {
    setGuests((list) =>
      list.map((guest, i) => (i === index ? { ...guest, ...change } : guest)),
    );
    setStart(null);
    setTaken(false);
  };
  const addGuest = () => {
    const index = guests.length;
    setGuests((list) => [
      ...list,
      { key: nextKey.current++, services: [], staff: null },
    ]);
    setStart(null);
    setStage({ kind: "services", index });
  };
  const removeGuest = (index: number) => {
    setGuests((list) => list.filter((_, i) => i !== index));
    setStart(null);
  };

  const back = (): Stage | null => {
    if (stage.kind === "services") return { kind: "guests" };
    if (stage.kind === "staff") return { kind: "services", index: stage.index };
    if (stage.kind === "time") return { kind: "guests" };
    if (stage.kind === "details") return { kind: "time" };
    return null;
  };
  const previous = back();
  const step = STEP_OF[stage.kind];
  const editing =
    stage.kind === "services" || stage.kind === "staff"
      ? guests[stage.index]
      : undefined;

  // The bottom bar: what is chosen so far, and the way forward.
  const bar = (() => {
    if (stage.kind === "guests") {
      return {
        text: tg("people", { count: guests.length }),
        // Always pressable: when someone is missing, it shows who.
        enabled: true,
        next: () => {
          if (ready) {
            setStage({ kind: "time" });
            return;
          }
          setNudge(true);
          document
            .getElementById(`guest-${missing[0] ?? 0}`)
            ?.scrollIntoView({ behavior: "smooth", block: "center" });
        },
      };
    }
    if (stage.kind === "services" && editing) {
      return {
        text: t("servicesCount", { count: editing.services.length }),
        enabled: editing.services.length > 0,
        next: () => setStage({ kind: "staff", index: stage.index }),
      };
    }
    if (stage.kind === "time") {
      return {
        text: tg("people", { count: guests.length }),
        enabled: start !== null,
        next: () => setStage({ kind: "details" }),
      };
    }
    return null;
  })();

  return (
    <div ref={top} className="scroll-mt-24 pb-32">
      <div className="mt-8 flex items-center justify-between gap-3">
        {previous ? (
          <button
            type="button"
            onClick={() => setStage(previous)}
            className="min-h-11 rounded-full px-3 text-sm font-semibold text-rose-dark hover:bg-blush"
          >
            <span aria-hidden="true" className="inline-block rtl:rotate-180">
              ←
            </span>{" "}
            {t("back")}
          </button>
        ) : (
          <Link
            href="/book"
            className="flex min-h-11 items-center rounded-full px-3 text-sm font-semibold text-rose-dark hover:bg-blush"
          >
            {tg("single")}
          </Link>
        )}
        <p className="text-sm text-ink-soft">
          {t("stepOf", { step, total: STEPS })}
        </p>
      </div>
      <div
        className="mt-3 grid grid-cols-3 gap-2"
        role="progressbar"
        aria-valuemin={1}
        aria-valuemax={STEPS}
        aria-valuenow={step}
        aria-label={t("stepOf", { step, total: STEPS })}
      >
        {[1, 2, 3].map((n) => (
          <span
            key={n}
            className={cn(
              "h-1.5 rounded-full transition-colors",
              n <= step ? "bg-rose-dark" : "bg-sand",
            )}
          />
        ))}
      </div>

      {stage.kind === "guests" && (
        <section className="animate-rise mt-10">
          <h2 className="text-lg font-semibold">{tg("whoIsComing")}</h2>
          <p className="mt-1 text-sm text-ink-soft">{tg("hint")}</p>
          <ul className="mt-4 grid gap-3">
            {guests.map((guest, index) => (
              <li
                key={guest.key}
                id={`guest-${index}`}
                className={cn(
                  "flex items-center justify-between gap-3 rounded-2xl border-2 p-4",
                  complete(guest)
                    ? "border-transparent bg-sand"
                    : nudge
                      ? "border-rose-dark bg-blush"
                      : "border-dashed border-rose bg-white",
                )}
              >
                <span className="min-w-0">
                  <span className="block font-semibold">{label(index)}</span>
                  <span className="block truncate text-sm text-ink-soft">
                    {guest.services.length ? (
                      <bdi>
                        {guest.services.map((s) => s.name).join(" + ")}
                        {guest.staff && ` · ${guest.staff.name}`}
                      </bdi>
                    ) : (
                      tg("chooseServices")
                    )}
                  </span>
                  {guest.services.length > 0 && (
                    <span className="font-display mt-1 block text-rose-dark">
                      {formatPrice(priceOf(guest), locale)}
                    </span>
                  )}
                </span>
                <span className="flex shrink-0 gap-1">
                  {index > 1 && (
                    <button
                      type="button"
                      onClick={() => removeGuest(index)}
                      className="min-h-11 rounded-full px-3 text-sm font-semibold text-ink-soft hover:bg-blush"
                      aria-label={`${tg("remove")}: ${label(index)}`}
                    >
                      {tg("remove")}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setStage({ kind: "services", index })}
                    className={buttonStyles(
                      guest.services.length ? "outline" : "primary",
                      "min-h-11 px-4",
                    )}
                    aria-label={`${guest.services.length ? tg("edit") : tg("chooseServices")}: ${label(index)}`}
                  >
                    {guest.services.length ? tg("edit") : tg("chooseServices")}
                  </button>
                </span>
              </li>
            ))}
          </ul>
          {guests.length < MAX_GUESTS ? (
            <button
              type="button"
              onClick={addGuest}
              className={buttonStyles("outline", "mt-4 w-full gap-2")}
            >
              <span aria-hidden="true">+</span> {tg("addGuest")}
            </button>
          ) : (
            <p className="mt-4 text-sm text-ink-soft">
              {tg("maxGuests", { max: MAX_GUESTS })}
            </p>
          )}
          {!ready && (
            <p
              role={nudge ? "alert" : undefined}
              className={cn(
                "mt-4 text-sm",
                nudge ? "rounded-2xl bg-blush p-4 text-ink" : "text-ink-soft",
              )}
            >
              {tg("incomplete", {
                who: missing.map((index) => label(index)).join(", "),
              })}
            </p>
          )}
        </section>
      )}

      {stage.kind === "services" && editing && (
        <>
          <p className="mt-8 rounded-2xl bg-blush px-4 py-3 text-sm font-semibold">
            {tg("forWhom", { who: label(stage.index) })}
          </p>
          <ServiceStep
            services={services}
            selected={editing.services}
            onToggle={(service) => {
              const added = editing.services.some((s) => s.id === service.id);
              if (!added && editing.services.length >= MAX_SERVICES) return;
              update(stage.index, {
                staff: null,
                services: added
                  ? editing.services.filter((s) => s.id !== service.id)
                  : [...editing.services, service],
              });
            }}
          />
        </>
      )}

      {stage.kind === "staff" && editing && (
        <>
          <p className="mt-8 rounded-2xl bg-blush px-4 py-3 text-sm font-semibold">
            {tg("forWhom", { who: label(stage.index) })}
          </p>
          <StaffStep
            apiUrl={apiUrl}
            serviceIds={editing.services.map((s) => s.id)}
            selected={editing.staff}
            onSelect={(staff) => {
              update(stage.index, { staff });
              setStage({ kind: "guests" });
            }}
          />
        </>
      )}

      {stage.kind === "time" && (
        <>
          {taken && (
            <p role="alert" className="mt-6 rounded-2xl bg-blush p-4">
              {t("errors.taken")}
            </p>
          )}
          <TimeStep
            apiUrl={apiUrl}
            title={tg("chooseTime")}
            // Makes the cached times specific to this group.
            serviceIds={payload.map((guest) => guest.serviceIds.join("+"))}
            staffId={payload.map((guest) => guest.staffId).join("|")}
            date={date}
            start={start}
            onDate={(next) => {
              setDate(next);
              setStart(null);
            }}
            onStart={setStart}
            loadSlots={(day) => fetchGroupSlots(apiUrl, day, payload)}
          />
        </>
      )}

      {stage.kind === "details" && start && (
        <GroupDetails
          apiUrl={apiUrl}
          guests={payload}
          labels={guests.map((_, index) => label(index))}
          start={start}
          total={total}
          onDone={setDone}
          onTaken={() => {
            setTaken(true);
            setStart(null);
            setStage({ kind: "time" });
          }}
        />
      )}

      {bar && (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-sand bg-white/95 backdrop-blur">
          <div className="mx-auto flex w-full max-w-2xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
            <p className="min-w-0 text-sm" aria-live="polite">
              <span className="block font-semibold">{bar.text}</span>
              <span className="block text-ink-soft">
                {formatPrice(total, locale)}
              </span>
            </p>
            <button
              type="button"
              disabled={!bar.enabled}
              onClick={bar.next}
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

/** Booking for several people who start together, like a group visit. */
export function GroupFlow(props: GroupFlowProps) {
  const [queryClient] = useState(
    () => new QueryClient({ defaultOptions: { queries: { retry: 1 } } }),
  );

  return (
    <QueryClientProvider client={queryClient}>
      <GroupSteps {...props} />
    </QueryClientProvider>
  );
}
