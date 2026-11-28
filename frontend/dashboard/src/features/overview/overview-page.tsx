import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Link } from "react-router";
import { z } from "zod";
import {
  CARD,
  ErrorNote,
  Loading,
  OUTLINE,
  PageTitle,
} from "@/components/ui/kit";
import { bookingSchema } from "@/features/bookings/booking-api";
import { BookingCard } from "@/features/bookings/booking-card";
import { adminRequest } from "@/services/api";
import { useAdminList } from "@/services/resource";
import { toSalonDay } from "@/shared";

const summarySchema = z.object({
  data: z.object({
    next24Hours: z.number(),
    upcoming: z.number(),
    newMessages: z.number(),
  }),
});

export function OverviewPage() {
  const summary = useQuery({
    queryKey: ["bookings", "summary"],
    queryFn: async () =>
      summarySchema.parse(await adminRequest("bookings/summary")).data,
    refetchInterval: 60_000,
  });
  // Fixed when the page opens, so the list's cache key stays the same.
  const [now] = useState(() => new Date().toISOString());
  const upcoming = useAdminList("bookings", bookingSchema, {
    status: "confirmed",
    from: now,
    limit: "100",
  });
  // The API lists latest first; show the soonest ones here.
  const next = upcoming.data?.data.toReversed().slice(0, 5) ?? [];

  const cards = summary.data
    ? [
        ["Next 24 hours", summary.data.next24Hours],
        ["All upcoming", summary.data.upcoming],
        ["New messages", summary.data.newMessages],
      ]
    : [];

  return (
    <div className="animate-rise grid gap-4">
      <PageTitle title="Overview">
        <Link
          to={`/bookings?day=${toSalonDay(new Date())}`}
          className={OUTLINE}
        >
          Today's bookings
        </Link>
      </PageTitle>
      {summary.isPending ? (
        <Loading />
      ) : summary.isError ? (
        <ErrorNote error={summary.error} />
      ) : (
        <dl className="grid gap-3 sm:grid-cols-3">
          {cards.map(([label, value]) => (
            <div key={label} className={CARD}>
              <dt className="text-sm text-ink-soft">{label}</dt>
              <dd className="mt-1 text-3xl font-semibold text-rose-deep">
                {value}
              </dd>
            </div>
          ))}
        </dl>
      )}
      <h2 className="mt-2 text-lg font-semibold">Next appointments</h2>
      {upcoming.isError ? (
        <ErrorNote error={upcoming.error} />
      ) : next.length === 0 ? (
        <p className={CARD}>
          {upcoming.isPending ? "Loading…" : "No upcoming bookings."}
        </p>
      ) : (
        <ul className="grid gap-3">
          {next.map((booking) => (
            <BookingCard key={booking._id} booking={booking} />
          ))}
        </ul>
      )}
    </div>
  );
}
