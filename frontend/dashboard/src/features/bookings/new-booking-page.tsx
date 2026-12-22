import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router";
import { z } from "zod";
import { Icon, type IconName } from "@/components/ui/icons";
import {
  CARD,
  ErrorNote,
  INPUT,
  PageTitle,
  PRIMARY,
  QUIET,
} from "@/components/ui/kit";
import { useSession } from "@/features/auth/use-session";
import { formatDay, formatSalonTime } from "@/lib/format";
import {
  BOOKING_WINDOW_DAYS,
  formatPrice,
  toSalonDay,
  upcomingSalonDays,
} from "@/shared";
import { publicData, useCreateBooking } from "./booking-api";

const staffList = z.array(z.object({ id: z.string(), name: z.string() }));
const catalogSchema = z.object({
  services: z.array(
    z.object({
      id: z.string(),
      name: z.string(),
      durationMinutes: z.number(),
      price: z.number(),
      category: z.string().nullable(),
    }),
  ),
});
const slotList = z.array(z.object({ start: z.string() }));
const FIELD = "grid gap-1 text-sm font-semibold";
const EMPTY = {
  serviceId: "",
  staffId: "",
  day: "",
  start: "",
  name: "",
  phone: "",
  email: "",
};

/** Adds a walk-in or phone booking, using the same free times as customers. */
export function NewBookingPage() {
  // The calendar opens this page with the day, time and stylist clicked.
  const [params] = useSearchParams();
  const wantedTime = params.get("time") ?? "";
  const days = upcomingSalonDays(BOOKING_WINDOW_DAYS, new Date());
  const [form, setForm] = useState(() => ({
    ...EMPTY,
    day: days.includes(params.get("day") ?? "")
      ? (params.get("day") ?? "")
      : "",
  }));
  const navigate = useNavigate();
  const create = useCreateBooking();
  // The public catalog (active services), so a stylist's role needs no
  // access to the Services section to add a walk-in.
  const services = useQuery({
    queryKey: ["bookings", "catalog"],
    queryFn: () => publicData("catalog?lang=en", catalogSchema),
  });
  const { serviceId, staffId, day } = form;
  const { data: session } = useSession();
  const ownStaffId = session?.admin.staffId ?? null;
  const staff = useQuery({
    queryKey: ["bookings", "staff", serviceId],
    queryFn: () => publicData(`services/${serviceId}/staff`, staffList),
    enabled: serviceId !== "",
    // A stylist adds bookings for herself only.
    select: (members) =>
      ownStaffId ? members.filter((m) => m.id === ownStaffId) : members,
  });
  const slots = useQuery({
    queryKey: ["bookings", "slots", serviceId, staffId, day],
    queryFn: () =>
      publicData(
        `availability?${new URLSearchParams({ serviceId, staffId, date: day })}`,
        slotList,
      ),
    enabled: staffId !== "" && day !== "",
    staleTime: 0,
  });
  const update = (change: Partial<typeof EMPTY>) =>
    setForm((current) => ({ ...current, ...change }));
  const wantedStaff = ownStaffId ?? params.get("staff") ?? "";

  // Once a service is chosen, pick the stylist from the calendar if she
  // does it, then the clicked time if it is free.
  useEffect(() => {
    if (staffId || !wantedStaff || !staff.data) return;
    if (staff.data.some((m) => m.id === wantedStaff))
      setForm((current) => ({ ...current, staffId: wantedStaff }));
  }, [staff.data, staffId, wantedStaff]);
  useEffect(() => {
    if (form.start || !wantedTime || !slots.data) return;
    const match = slots.data.find(
      (slot) => formatSalonTime(slot.start) === wantedTime,
    );
    if (match) setForm((current) => ({ ...current, start: match.start }));
  }, [slots.data, form.start, wantedTime]);
  const loadError = services.error ?? staff.error ?? slots.error;
  const service = services.data?.services.find((s) => s.id === serviceId);
  const member = staff.data?.find((m) => m.id === staffId);

  return (
    <div className="animate-rise">
      <PageTitle title="New booking">
        <Link to="/bookings" className={QUIET}>
          All bookings
        </Link>
      </PageTitle>
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <form
          className={`${CARD} grid gap-4`}
          onSubmit={(event) => {
            event.preventDefault();
            const { day: _day, ...booking } = form;
            create.mutate(booking, {
              onSuccess: () =>
                navigate(
                  `/calendar?view=day&date=${toSalonDay(new Date(form.start))}`,
                ),
            });
          }}
        >
          <label className={FIELD}>
            Service
            <select
              required
              className={INPUT}
              value={serviceId}
              onChange={(e) =>
                update({ serviceId: e.target.value, staffId: "", start: "" })
              }
            >
              <option value="">Choose…</option>
              {services.data?.services.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </label>
          <label className={FIELD}>
            Team member
            <select
              required
              className={INPUT}
              value={staffId}
              disabled={!serviceId}
              onChange={(e) => update({ staffId: e.target.value, start: "" })}
            >
              <option value="">Choose…</option>
              {staff.data?.map((member) => (
                <option key={member.id} value={member.id}>
                  {member.name}
                </option>
              ))}
            </select>
          </label>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className={FIELD}>
              Day
              <select
                required
                className={INPUT}
                value={day}
                disabled={!staffId}
                onChange={(e) => update({ day: e.target.value, start: "" })}
              >
                <option value="">Choose…</option>
                {days.map((value) => (
                  <option key={value} value={value}>
                    {new Date(`${value}T12:00:00Z`).toUTCString().slice(0, 11)}
                  </option>
                ))}
              </select>
            </label>
            <label className={FIELD}>
              Free time
              <select
                required
                className={INPUT}
                value={form.start}
                disabled={!slots.data?.length}
                onChange={(e) => update({ start: e.target.value })}
              >
                <option value="">
                  {slots.data?.length === 0 ? "No free times" : "Choose…"}
                </option>
                {slots.data?.map((slot) => (
                  <option key={slot.start} value={slot.start}>
                    {formatSalonTime(slot.start)}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <label className={FIELD}>
            Customer name
            <input
              required
              minLength={2}
              maxLength={80}
              className={INPUT}
              value={form.name}
              onChange={(e) => update({ name: e.target.value })}
            />
          </label>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className={FIELD}>
              Phone
              <input
                required
                type="tel"
                dir="ltr"
                minLength={6}
                maxLength={20}
                className={INPUT}
                value={form.phone}
                onChange={(e) => update({ phone: e.target.value })}
              />
            </label>
            <label className={FIELD}>
              Email
              <input
                required
                type="email"
                dir="ltr"
                maxLength={254}
                className={INPUT}
                value={form.email}
                onChange={(e) => update({ email: e.target.value })}
              />
            </label>
          </div>
          <p className="text-sm text-ink-soft">
            The confirmation email is sent to this address and to the salon
            owner.
          </p>
          {(create.isError || loadError) && (
            <ErrorNote error={create.error ?? loadError} />
          )}
          <button
            type="submit"
            className={PRIMARY}
            disabled={create.isPending || !form.start}
          >
            {create.isPending ? "Booking…" : "Create booking"}
          </button>
        </form>
        <BookingSummary
          service={service}
          member={member?.name}
          day={day}
          start={form.start}
          customer={form}
        />
      </div>
    </div>
  );
}

interface SummaryProps {
  readonly service:
    | {
        name: string;
        durationMinutes: number;
        price: number;
        category: string | null;
      }
    | undefined;
  readonly member: string | undefined;
  readonly day: string;
  readonly start: string;
  readonly customer: { name: string; phone: string; email: string };
}

/** What the booking will be, filled in as the form is. */
function BookingSummary(props: SummaryProps) {
  const { service, member, day, start, customer } = props;
  const end =
    service && start
      ? new Date(
          Date.parse(start) + service.durationMinutes * 60_000,
        ).toISOString()
      : "";
  const rows: {
    icon: IconName;
    label: string;
    value: string;
    extra?: string;
  }[] = [
    {
      icon: "scissors",
      label: "Service",
      value: service?.name ?? "",
      extra: service
        ? [service.category, `${service.durationMinutes} min`]
            .filter(Boolean)
            .join(" · ")
        : undefined,
    },
    { icon: "team", label: "Team member", value: member ?? "" },
    {
      icon: "calendar",
      label: "When",
      value: day ? formatDay(day, "dddd D MMMM") : "",
      extra: start
        ? `${formatSalonTime(start)}–${formatSalonTime(end)}`
        : undefined,
    },
    {
      icon: "phone",
      label: "Customer",
      value: customer.name.trim(),
      extra:
        [customer.phone, customer.email].filter(Boolean).join(" · ") ||
        undefined,
    },
  ];
  const done = rows.filter((row) => row.value).length;

  return (
    <aside
      aria-label="Booking summary"
      className={`${CARD} grid gap-4 lg:sticky lg:top-24`}
    >
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-semibold">Booking summary</h2>
        <span className="rounded-full bg-sand px-2.5 py-0.5 text-xs font-semibold text-ink-soft">
          {done} of {rows.length}
        </span>
      </div>
      <ol className="grid gap-3">
        {rows.map((row) => (
          <li key={row.label} className="flex items-start gap-3">
            <span
              aria-hidden="true"
              className={`flex size-9 shrink-0 items-center justify-center rounded-full transition ${
                row.value ? "bg-rose-dark text-white" : "bg-sand text-ink-soft"
              }`}
            >
              <Icon name={row.icon} size={16} />
            </span>
            <span className="grid min-w-0 text-sm">
              <span className="text-xs font-semibold tracking-wide text-ink-soft uppercase">
                {row.label}
              </span>
              {row.value ? (
                <span className="truncate font-semibold">{row.value}</span>
              ) : (
                <span className="text-ink-soft">Not chosen yet</span>
              )}
              {row.extra && (
                <span className="truncate text-ink-soft">{row.extra}</span>
              )}
            </span>
          </li>
        ))}
      </ol>
      <div className="flex items-baseline justify-between gap-3 rounded-2xl bg-blush px-4 py-3">
        <span className="text-sm font-semibold">Price</span>
        <span className="text-2xl font-semibold text-rose-dark">
          {service ? formatPrice(service.price, "en") : "—"}
        </span>
      </div>
    </aside>
  );
}
