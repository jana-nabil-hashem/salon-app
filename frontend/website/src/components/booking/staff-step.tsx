"use client";

import { useQuery } from "@tanstack/react-query";
import { useLocale, useTranslations } from "next-intl";
import { RatingBadge } from "@/components/ui/rating-badge";
import { fetchStaff } from "@/services/booking-api";
import type { StaffMember } from "@/shared";
import { Choice, LoadError, Loading, Step } from "./parts";

/** Lets the salon give the booking to whichever stylist is free. */
export const ANY_STAFF = "any";

interface StaffStepProps {
  readonly apiUrl: string;
  readonly serviceIds: readonly string[];
  readonly selected: StaffMember | null;
  readonly onSelect: (staff: StaffMember) => void;
}

export function StaffStep(props: StaffStepProps) {
  const t = useTranslations("booking");
  const locale = useLocale();
  const query = useQuery({
    queryKey: ["staff", props.serviceIds.join(","), locale],
    queryFn: () => fetchStaff(props.apiUrl, props.serviceIds, locale),
    // Usually loaded already, while the services were being chosen.
    staleTime: 60_000,
  });

  return (
    <Step title={t("chooseStaff")}>
      {query.isPending ? (
        <Loading />
      ) : query.isError ? (
        <LoadError onRetry={() => query.refetch()} />
      ) : query.data.length === 0 ? (
        <p className="text-ink-soft">{t("noStaff")}</p>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {query.data.length > 1 && (
            <Choice
              selected={props.selected?.id === ANY_STAFF}
              onSelect={() =>
                props.onSelect({
                  id: ANY_STAFF,
                  name: t("anyStaff"),
                  role: t("anyStaffHint"),
                  rating: null,
                })
              }
              className="p-4 text-center"
            >
              <span
                aria-hidden="true"
                className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-rose-dark text-2xl text-white"
              >
                ✦
              </span>
              <span className="mt-2 block font-semibold">{t("anyStaff")}</span>
              <span className="block text-sm text-ink-soft">
                {t("anyStaffHint")}
              </span>
            </Choice>
          )}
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
              <RatingBadge
                rating={member.rating}
                className="mt-1 justify-center text-xs"
              />
            </Choice>
          ))}
        </div>
      )}
    </Step>
  );
}
