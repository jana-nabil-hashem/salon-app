import { useQuery } from "@tanstack/react-query";
import { useEffect, useRef } from "react";
import { useNavigate, useSearchParams } from "react-router";
import { z } from "zod";
import { Icon } from "@/components/ui/icons";
import { ErrorNote, PRIMARY } from "@/components/ui/kit";
import { useSession } from "@/features/auth/use-session";
import type { Booking } from "@/features/bookings/booking-api";
import { BookingDetails } from "@/features/bookings/booking-card";
import { staffSchema } from "@/features/team/staff-model";
import {
  formatDay,
  formatSalonTime,
  salonPosition,
  salonToday,
  shiftDay,
} from "@/lib/format";
import { adminRequest } from "@/services/api";
import { canOpen } from "@/services/auth-api";
import {
  place,
  stylistColor,
  useRangeBookings,
  type View,
  visibleDays,
} from "./calendar-model";
import { MonthGrid } from "./month-grid";
import { type Column, TimeGrid } from "./time-grid";

const VIEWS: readonly View[] = ["day", "week", "month"];
const DAY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

function title(view: View, day: string, days: readonly string[]) {
  if (view === "day") return formatDay(day, "dddd, D MMMM YYYY");
  if (view === "month") return formatDay(day, "MMMM YYYY");
  const first = days[0] ?? day;
  const last = days.at(-1) ?? day;
  return first.slice(0, 7) === last.slice(0, 7)
    ? `${formatDay(first, "D")} – ${formatDay(last, "D MMMM YYYY")}`
    : `${formatDay(first, "D MMM")} – ${formatDay(last, "D MMM YYYY")}`;
}

export function CalendarPage() {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const { data: session } = useSession();
  const ownStaffId = session?.admin.staffId ?? null;
  const showTeam = !ownStaffId && canOpen(session, "staff");

  const smallScreen = typeof window !== "undefined" && window.innerWidth < 768;
  const viewParam = params.get("view");
  const view: View = VIEWS.includes(viewParam as View)
    ? (viewParam as View)
    : smallScreen
      ? "day"
      : "week";
  const dateParam = params.get("date") ?? "";
  const day = DAY_PATTERN.test(dateParam) ? dateParam : salonToday();
  const staffFilter = ownStaffId ? "" : (params.get("staff") ?? "");
  const openId = params.get("booking");

  const set = (changes: Record<string, string | null>) =>
    setParams(
      (current) => {
        const next = new URLSearchParams(current);
        for (const [key, value] of Object.entries(changes)) {
          if (value) next.set(key, value);
          else next.delete(key);
        }
        return next;
      },
      { replace: true },
    );

  const days = visibleDays(view, day);
  const bookings = useRangeBookings(days, staffFilter);
  const team = useQuery({
    queryKey: ["staff", "calendar"],
    queryFn: async () =>
      z
        .object({ data: z.array(staffSchema) })
        .parse(await adminRequest("staff?limit=100")),
    enabled: showTeam,
  });
  const members = showTeam
    ? (team.data?.data ?? []).filter((m) => m.isActive)
    : [];
  const placed = place(bookings.data ?? []);

  const columns: Column[] =
    view === "day" && showTeam && !staffFilter && members.length > 0
      ? [
          ...members.map((member) => ({
            key: member._id,
            day,
            title: member.name.en || member.name.ar,
            subtitle: undefined,
            staffId: member._id,
            items: placed.filter(
              (p) => p.day === day && p.booking.staff === member._id,
            ),
          })),
          // Bookings whose stylist is no longer listed still show up.
          ...(placed.some(
            (p) =>
              p.day === day && !members.some((m) => m._id === p.booking.staff),
          )
            ? [
                {
                  key: "other",
                  day,
                  title: "Other",
                  items: placed.filter(
                    (p) =>
                      p.day === day &&
                      !members.some((m) => m._id === p.booking.staff),
                  ),
                },
              ]
            : []),
        ]
      : days.map((d) => ({
          key: d,
          day: d,
          title: formatDay(d, view === "day" ? "D MMMM" : "D"),
          subtitle: formatDay(d, "ddd"),
          staffId: ownStaffId ?? (staffFilter || undefined),
          items: placed.filter((p) => p.day === d),
        }));

  const step = (amount: number) => set({ date: shiftDay(day, amount, view) });

  const openBooking = (booking: Booking) => set({ booking: booking._id });
  const selected = bookings.data?.find((b) => b._id === openId) ?? null;

  const addBooking = (d: string, time?: string, staffId?: string) => {
    const query = new URLSearchParams({ day: d });
    if (time) query.set("time", time);
    if (staffId) query.set("staff", staffId);
    navigate(`/bookings/new?${query}`);
  };

  const confirmedCount = placed.filter(
    (p) => p.booking.status === "confirmed" && days.includes(p.day),
  ).length;

  return (
    <div className="grid gap-4">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => set({ date: null })}
            className="rounded-lg border border-sand bg-white px-3 py-1.5 text-sm font-semibold hover:bg-cream"
          >
            Today
          </button>
          <button
            type="button"
            aria-label={`Previous ${view}`}
            onClick={() => step(-1)}
            className="grid size-9 place-items-center rounded-lg hover:bg-white"
          >
            <Icon name="left" size={18} />
          </button>
          <button
            type="button"
            aria-label={`Next ${view}`}
            onClick={() => step(1)}
            className="grid size-9 place-items-center rounded-lg hover:bg-white"
          >
            <Icon name="right" size={18} />
          </button>
        </div>
        <div className="min-w-0 flex-1">
          <h1 className="truncate font-serif text-xl font-bold md:text-2xl">
            {title(view, day, days)}
          </h1>
          <p className="text-xs text-ink-soft">
            {bookings.isPending
              ? "Loading appointments…"
              : `${confirmedCount} upcoming or open appointment${confirmedCount === 1 ? "" : "s"}${bookings.isFetching ? " · updating" : ""}`}
          </p>
        </div>

        {showTeam && (
          <select
            aria-label="Stylist"
            value={staffFilter}
            onChange={(e) => set({ staff: e.target.value })}
            className="rounded-lg border border-sand bg-white px-3 py-2 text-sm"
          >
            <option value="">All stylists</option>
            {members.map((m) => (
              <option key={m._id} value={m._id}>
                {m.name.en || m.name.ar}
              </option>
            ))}
          </select>
        )}

        <fieldset className="flex rounded-lg border border-sand bg-white p-0.5">
          <legend className="sr-only">View</legend>
          {VIEWS.map((v) => (
            <button
              key={v}
              type="button"
              aria-pressed={view === v}
              onClick={() => set({ view: v })}
              className={`rounded-md px-3 py-1.5 text-sm capitalize transition ${view === v ? "bg-rose-dark font-semibold text-white" : "hover:bg-cream"}`}
            >
              {v}
            </button>
          ))}
        </fieldset>

        <button
          type="button"
          onClick={() =>
            addBooking(
              day < salonToday() ? salonToday() : day,
              undefined,
              ownStaffId ?? (staffFilter || undefined),
            )
          }
          className={`${PRIMARY} gap-1.5`}
        >
          <Icon name="plus" size={16} /> Add
        </button>
      </div>

      {bookings.isError && <ErrorNote error={bookings.error} />}

      {view === "month" ? (
        <MonthGrid
          days={days}
          month={day.slice(0, 7)}
          items={placed}
          onOpen={openBooking}
          onDay={(d) => set({ view: "day", date: d })}
        />
      ) : (
        <TimeGrid columns={columns} onOpen={openBooking} onAdd={addBooking} />
      )}

      {showTeam && members.length > 0 && (
        <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink-soft">
          {members.map((m) => (
            <li key={m._id} className="flex items-center gap-1.5">
              <span
                aria-hidden="true"
                className="size-2.5 rounded-full"
                style={{ background: stylistColor(m._id).border }}
              />
              {m.name.en || m.name.ar}
            </li>
          ))}
        </ul>
      )}

      <BookingDialog
        booking={selected}
        onClose={() => set({ booking: null })}
      />
    </div>
  );
}

function BookingDialog({
  booking,
  onClose,
}: {
  readonly booking: Booking | null;
  readonly onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (booking && !dialog.open) dialog.showModal();
    if (!booking && dialog.open) dialog.close();
  }, [booking]);

  return (
    // biome-ignore lint/a11y/useKeyWithClickEvents: a click on the backdrop closes it; Escape already does for keyboards.
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="m-auto w-[min(36rem,calc(100%-2rem))] rounded-2xl bg-white p-0 text-ink shadow-xl backdrop:bg-ink/40"
    >
      {booking && (
        <div className="grid gap-4 p-5 md:p-6">
          <div className="flex items-start gap-3">
            <span
              aria-hidden="true"
              className="mt-1.5 size-3 shrink-0 rounded-full"
              style={{
                background: stylistColor(
                  booking.staff ?? booking.snapshot.staffName,
                ).border,
              }}
            />
            <div className="min-w-0 flex-1">
              <h2 className="font-serif text-xl font-bold">
                {booking.customer.name}
              </h2>
              <p className="text-sm text-ink-soft">
                {booking.snapshot.serviceName} · {booking.snapshot.staffName}
              </p>
              <p className="text-sm font-semibold">
                {formatDay(salonPosition(booking.start).day, "ddd D MMM")} ·{" "}
                {formatSalonTime(booking.start)}–{formatSalonTime(booking.end)}
              </p>
            </div>
            <button
              type="button"
              aria-label="Close"
              onClick={onClose}
              className="grid size-9 place-items-center rounded-lg hover:bg-cream"
            >
              <Icon name="close" size={18} />
            </button>
          </div>
          <BookingDetails booking={booking} />
        </div>
      )}
    </dialog>
  );
}
