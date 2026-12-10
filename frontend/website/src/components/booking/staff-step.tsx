"use client";

import { useQuery } from "@tanstack/react-query";
import { useLocale, useTranslations } from "next-intl";
import { fetchStaff } from "@/services/booking-api";
import type { StaffMember } from "@/shared";
import { Choice, LoadError, Loading, Step } from "./parts";

interface StaffStepProps {
  readonly apiUrl: string;
  readonly serviceId: string;
  readonly selected: StaffMember | null;
  readonly onSelect: (staff: StaffMember) => void;
}

export function StaffStep(props: StaffStepProps) {
  const t = useTranslations("booking");
  const locale = useLocale();
  const query = useQuery({
    queryKey: ["staff", props.serviceId, locale],
    queryFn: () => fetchStaff(props.apiUrl, props.serviceId, locale),
  });

  return (
    <Step title={t("chooseStaff")} scrollOnShow>
      {query.isPending ? (
        <Loading />
      ) : query.isError ? (
        <LoadError onRetry={() => query.refetch()} />
      ) : query.data.length === 0 ? (
        <p className="text-ink-soft">{t("noStaff")}</p>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {query.data.map((member) => (
            <Choice
              key={member.id}
              selected={props.selected?.id === member.id}
              onSelect={() => props.onSelect(member)}
              className="p-4 text-center"
            >
              <span
                aria-hidden="true"
                className="font-display mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-blush text-2xl text-rose-deep"
              >
                {member.name.charAt(0)}
              </span>
              <span className="mt-2 block font-semibold">
                <bdi>{member.name}</bdi>
              </span>
              {member.role && (
                <span className="block text-sm text-ink-soft">
                  <bdi>{member.role}</bdi>
                </span>
              )}
            </Choice>
          ))}
        </div>
      )}
    </Step>
  );
}
