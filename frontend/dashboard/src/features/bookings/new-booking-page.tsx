import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router";
import { z } from "zod";
import {
  CARD,
  ErrorNote,
  INPUT,
  PageTitle,
  PRIMARY,
  QUIET,
} from "@/components/ui/kit";
import { useSession } from "@/features/auth/use-session";
import { formatSalonTime } from "@/lib/format";
import { BOOKING_WINDOW_DAYS, toSalonDay, upcomingSalonDays } from "@/shared";
import { publicData, useCreateBooking } from "./booking-api";

const staffList = z.array(z.object({ id: z.string(), name: z.string() }));
const catalogSchema = z.object({
  services: z.array(z.object({ id: z.string(), name: z.string() })),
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

  return (
    <div className="animate-rise">
      <PageTitle title="New booking">
        <Link to="/bookings" className={QUIET}>
          All bookings
        </Link>
      </PageTitle>
      <form
        className={`${CARD} grid max-w-2xl gap-4`}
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
          The confirmation email is sent to this address and to the salon owner.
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
    </div>
  );
}
