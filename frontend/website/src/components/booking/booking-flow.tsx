"use client";

import {
  QueryClient,
  QueryClientProvider,
  useQueryClient,
} from "@tanstack/react-query";
import { useLocale, useTranslations } from "next-intl";
import { useReducer, useState } from "react";
import { formatDate, formatTime, type Locale, type Service } from "@/shared";
import { bookingReducer, initialState } from "./booking-state";
import { DetailsForm } from "./details-form";
import { InView } from "./parts";
import { ServiceStep } from "./service-step";
import { StaffStep } from "./staff-step";
import { Success } from "./success";
import { TimeStep } from "./time-step";

interface BookingFlowProps {
  readonly apiUrl: string;
  readonly services: readonly Service[];
  readonly initialServiceId: string | null;
}

function Steps({ apiUrl, services, initialServiceId }: BookingFlowProps) {
  const t = useTranslations("booking");
  const locale = useLocale() as Locale; // the layout allows only known locales
  const [state, dispatch] = useReducer(
    bookingReducer,
    initialState,
    (base) => ({
      ...base,
      service: services.find((item) => item.id === initialServiceId) ?? null,
    }),
  );
  const { service, staff, date, start } = state;
  const queryClient = useQueryClient();

  if (state.confirmation) return <Success booking={state.confirmation} />;

  return (
    <>
      <ServiceStep
        services={services}
        selected={service}
        onSelect={(next) => dispatch({ type: "service", service: next })}
      />
      {service && (
        <StaffStep
          key={service.id}
          apiUrl={apiUrl}
          serviceId={service.id}
          selected={staff}
          onSelect={(next) => dispatch({ type: "staff", staff: next })}
        />
      )}
      {service && staff && (
        <TimeStep
          apiUrl={apiUrl}
          serviceId={service.id}
          staffId={staff.id}
          date={date}
          start={start}
          onDate={(next) => dispatch({ type: "date", date: next })}
          onStart={(next) => dispatch({ type: "start", start: next })}
        />
      )}
      {state.slotTaken && (
        <p role="alert" className="mt-6 rounded-2xl bg-blush p-4">
          {t("errors.taken")}
        </p>
      )}
      {service && staff && start && (
        <InView>
          <DetailsForm
            apiUrl={apiUrl}
            choice={{ serviceId: service.id, staffId: staff.id, start }}
            summary={`${service.name} · ${staff.name} · ${formatDate(start, locale)} · ${formatTime(start, locale)}`}
            onDone={(confirmation) => dispatch({ type: "done", confirmation })}
            onTaken={() => {
              dispatch({ type: "taken" });
              queryClient.invalidateQueries({ queryKey: ["slots"] });
            }}
          />
        </InView>
      )}
    </>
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
