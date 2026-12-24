import { useQuery } from "@tanstack/react-query";
import { type ReactNode, useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router";
import { z } from "zod";
import { CategoryIcon } from "@/components/ui/category-icon";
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
import { formatDay, formatSalonTime, salonToday, shiftDay } from "@/lib/format";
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
const LEGEND = "mb-1 text-sm font-semibold";

/** A round choice button; dark when chosen. */
const chip = (on: boolean, extra = "") =>
  `flex min-h-11 items-center rounded-full border-2 px-4 text-sm font-semibold transition ${extra} ${
    on
      ? "border-rose-dark bg-rose-dark text-white"
      : "border-sand bg-white hover:border-rose-dark/40 hover:bg-blush"
  }`;

type CatalogService = z.infer<typeof catalogSchema>["services"][number];

type Field = keyof typeof EMPTY;
// Letters in any language, spaces, apostrophes, dots and dashes.
const NAME = /^[\p{L}\p{M}' .-]+$/u;
const EMAIL = /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)+$/;
const digitCount = (value: string) => value.replace(/\D/g, "").length;

/** What is wrong with each field, in the order they appear. */
function problems(form: typeof EMPTY): Partial<Record<Field, string>> {
  const name = form.name.trim();
  const phone = form.phone.trim();
  const email = form.email.trim();
  const found: Partial<Record<Field, string>> = {};
  if (!form.serviceId) found.serviceId = "Pick a service.";
  else if (!form.staffId) found.staffId = "Pick who does the service.";
  else if (!form.day) found.day = "Pick a day.";
  else if (!form.start) found.start = "Pick a free time.";
  if (!name) found.name = "Enter the customer's name.";
  else if (name.length < 2) found.name = "The name needs at least 2 letters.";
  else if (name.length > 80) found.name = "The name can have up to 80 letters.";
  else if (!NAME.test(name))
    found.name = "Use letters only, without numbers or symbols.";
  const full = fullPhone(form);
  if (!phone) found.phone = "Enter a phone number.";
  else if (!/^\+?[0-9 ()-]+$/.test(phone)) found.phone = "Use numbers only.";
  else if (digitCount(phone) < 6 || digitCount(full) > 15)
    found.phone = "Check the number: it looks too short or too long.";
  if (!email) found.email = "Enter an email address.";
  else if (!EMAIL.test(email) || email.length > 254)
    found.email = "Enter a full email address, like name@gmail.com.";
  return found;
}

/** Calling codes offered first; Lebanon is the default. */
const COUNTRIES = [
  ["LB", "Lebanon", "+961"],
  ["SY", "Syria", "+963"],
  ["JO", "Jordan", "+962"],
  ["IQ", "Iraq", "+964"],
  ["AE", "United Arab Emirates", "+971"],
  ["SA", "Saudi Arabia", "+966"],
  ["QA", "Qatar", "+974"],
  ["KW", "Kuwait", "+965"],
  ["EG", "Egypt", "+20"],
  ["TR", "Turkey", "+90"],
  ["CY", "Cyprus", "+357"],
  ["FR", "France", "+33"],
  ["DE", "Germany", "+49"],
  ["GB", "United Kingdom", "+44"],
  ["US", "USA or Canada", "+1"],
  ["AU", "Australia", "+61"],
] as const;

/**
 * The number as saved: the calling code, then the local number without
 * its leading 0. A number typed with its own + code is kept as it is.
 */
function fullPhone(form: typeof EMPTY): string {
  const local = form.phone.trim();
  if (local.startsWith("+")) return local;
  return `${form.countryCode} ${local.replace(/^0+/, "")}`;
}

/** Keeps digits (Arabic ones turned into 0-9), +, spaces, brackets and dashes. */
const cleanPhone = (value: string) =>
  value
    .replace(/[\u0660-\u0669\u06f0-\u06f9]/g, (d) =>
      String(d.charCodeAt(0) & 0xf),
    )
    .replace(/[^0-9+ ()-]/g, "");

function Star() {
  return (
    <span aria-hidden="true" className="ms-0.5 text-rose-dark">
      *
    </span>
  );
}

function FieldError({
  id,
  message,
}: {
  readonly id: string;
  readonly message?: string;
}) {
  if (!message) return null;
  return (
    <p
      id={id}
      className="animate-rise flex items-center gap-1.5 text-sm font-semibold text-red-700"
    >
      <span
        aria-hidden="true"
        className="flex size-4 shrink-0 items-center justify-center rounded-full bg-red-700 text-[0.65rem] text-white"
      >
        !
      </span>
      {message}
    </p>
  );
}

interface TextFieldProps {
  readonly field: "name" | "phone" | "email";
  readonly label: string;
  readonly value: string;
  readonly error: string | undefined;
  readonly type?: "text" | "tel" | "email";
  readonly placeholder?: string;
  readonly ltr?: boolean;
  readonly onChange: (value: string) => void;
  readonly onBlur: () => void;
  /** Shown joined to the start of the box, such as a calling code. */
  readonly prefix?: ReactNode;
}

function TextField(props: TextFieldProps) {
  const errorId = `error-${props.field}`;
  const inputId = `field-${props.field}`;
  return (
    <div className={FIELD}>
      <label htmlFor={inputId}>
        {props.label}
        <Star />
      </label>
      <div className="flex">
        {props.prefix}
        <input
          id={inputId}
          type={props.type ?? "text"}
          dir={props.ltr ? "ltr" : undefined}
          inputMode={props.type === "tel" ? "tel" : undefined}
          autoComplete="off"
          aria-required="true"
          aria-invalid={props.error ? true : undefined}
          aria-describedby={props.error ? errorId : undefined}
          placeholder={props.placeholder}
          value={props.value}
          onChange={(e) => props.onChange(e.target.value)}
          onBlur={props.onBlur}
          className={`${INPUT} font-normal placeholder:text-ink-soft/60 ${
            props.prefix ? "rounded-s-none" : ""
          } ${props.error ? "border-red-700!" : ""}`}
        />
      </div>
      <FieldError id={errorId} message={props.error} />
    </div>
  );
}
const EMPTY = {
  serviceId: "",
  staffId: "",
  day: "",
  start: "",
  name: "",
  phone: "",
  countryCode: "+961",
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
  const [touched, setTouched] = useState<ReadonlySet<Field>>(new Set());
  const [submitted, setSubmitted] = useState(false);
  const errors = problems(form);
  // A message shows once the field was left, or after pressing Create.
  const shown = (field: Field) =>
    submitted || touched.has(field) ? errors[field] : undefined;
  const touch = (field: Field) => setTouched((now) => new Set(now).add(field));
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
          className={`${CARD} grid gap-5`}
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            setSubmitted(true);
            const first = Object.keys(errors)[0];
            if (first) {
              const target =
                document.getElementById(`field-${first}`) ??
                document.getElementById(`error-${first}`);
              target?.scrollIntoView({ block: "center" });
              target?.focus();
              return;
            }
            const { day: _day, countryCode: _code, ...rest } = form;
            const booking = {
              ...rest,
              name: rest.name.trim(),
              phone: fullPhone(form),
              email: rest.email.trim(),
            };
            create.mutate(booking, {
              onSuccess: () =>
                navigate(
                  `/calendar?view=day&date=${toSalonDay(new Date(form.start))}`,
                ),
            });
          }}
        >
          <p className="-mb-2 text-sm text-ink-soft">
            Fields marked <Star /> are required.
          </p>
          <ServicePicker
            services={services.data?.services ?? []}
            loading={services.isPending}
            selected={service}
            onSelect={(id) => update({ serviceId: id, staffId: "", start: "" })}
          />
          <FieldError id="error-serviceId" message={shown("serviceId")} />
          {serviceId && (
            <fieldset className="animate-rise grid gap-2">
              <legend className={LEGEND}>
                Team member
                <Star />
              </legend>
              {staff.isPending ? (
                <p className="text-sm text-ink-soft">Loading the team…</p>
              ) : staff.data?.length === 0 ? (
                <p className="text-sm text-ink-soft">
                  Nobody on the team offers this service yet.
                </p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {staff.data?.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      aria-pressed={m.id === staffId}
                      onClick={() => update({ staffId: m.id, start: "" })}
                      className={chip(m.id === staffId, "gap-2 ps-1.5")}
                    >
                      <span
                        aria-hidden="true"
                        className={`flex size-8 items-center justify-center rounded-full text-sm font-semibold ${
                          m.id === staffId
                            ? "bg-white/20 text-white"
                            : "bg-blush text-rose-dark"
                        }`}
                      >
                        {m.name.slice(0, 1)}
                      </span>
                      {m.name}
                    </button>
                  ))}
                </div>
              )}
              <FieldError id="error-staffId" message={shown("staffId")} />
            </fieldset>
          )}
          {staffId && (
            <fieldset className="animate-rise grid gap-2">
              <legend className={LEGEND}>
                Day
                <Star />
              </legend>
              <DatePicker
                days={days}
                value={day}
                onChange={(value) => update({ day: value, start: "" })}
              />
              <FieldError id="error-day" message={shown("day")} />
            </fieldset>
          )}
          {staffId && day && (
            <fieldset className="animate-rise grid gap-2">
              <legend className={LEGEND}>
                Free time
                <Star />
              </legend>
              {slots.isPending ? (
                <p className="text-sm text-ink-soft">Finding free times…</p>
              ) : slots.data?.length === 0 ? (
                <p className="rounded-2xl bg-sand px-4 py-3 text-sm text-ink-soft">
                  No free times that day. Try another day.
                </p>
              ) : (
                <div className="grid grid-cols-[repeat(auto-fill,minmax(5rem,1fr))] gap-2">
                  {slots.data?.map((slot) => (
                    <button
                      key={slot.start}
                      type="button"
                      aria-pressed={slot.start === form.start}
                      onClick={() => update({ start: slot.start })}
                      className={chip(
                        slot.start === form.start,
                        "justify-center",
                      )}
                    >
                      {formatSalonTime(slot.start)}
                    </button>
                  ))}
                </div>
              )}
              <FieldError id="error-start" message={shown("start")} />
            </fieldset>
          )}
          <TextField
            field="name"
            label="Customer name"
            placeholder="First and last name"
            value={form.name}
            error={shown("name")}
            onChange={(value) => update({ name: value })}
            onBlur={() => touch("name")}
          />
          <div className="grid items-start gap-4 sm:grid-cols-2">
            <TextField
              field="phone"
              label="Phone"
              type="tel"
              ltr
              placeholder="70 123 456"
              value={form.phone}
              error={shown("phone")}
              onChange={(value) => update({ phone: cleanPhone(value) })}
              onBlur={() => touch("phone")}
              prefix={
                <select
                  aria-label="Country calling code"
                  value={form.countryCode}
                  onChange={(e) => update({ countryCode: e.target.value })}
                  className="min-h-11 shrink-0 cursor-pointer rounded-s-xl border-2 border-e-0 border-sand bg-cream ps-3 pe-1 text-sm font-semibold text-rose-dark focus:border-rose-dark focus:outline-none"
                >
                  {COUNTRIES.map(([iso, name, code]) => (
                    <option key={iso} value={code} title={name}>
                      {iso} {code}
                    </option>
                  ))}
                </select>
              }
            />
            <TextField
              field="email"
              label="Email"
              type="email"
              ltr
              placeholder="name@gmail.com"
              value={form.email}
              error={shown("email")}
              onChange={(value) => update({ email: value.replace(/\s/g, "") })}
              onBlur={() => touch("email")}
            />
          </div>
          <p className="text-sm text-ink-soft">
            The confirmation email is sent to this address and to the salon
            owner.
          </p>
          {(create.isError || loadError) && (
            <ErrorNote error={create.error ?? loadError} />
          )}
          <button type="submit" className={PRIMARY} disabled={create.isPending}>
            {create.isPending ? "Booking…" : "Create booking"}
          </button>
        </form>
        <BookingSummary
          service={service}
          member={member?.name}
          day={day}
          start={form.start}
          customer={{
            ...form,
            phone: form.phone.trim() ? fullPhone(form) : "",
          }}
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

interface ServicePickerProps {
  readonly services: readonly CatalogService[];
  readonly loading: boolean;
  readonly selected: CatalogService | undefined;
  readonly onSelect: (id: string) => void;
}

// The "All" category tab; not a real category name.
const ALL = "\u0000all";

/** Search and pick one service; once picked it shows as a card. */
function ServicePicker(props: ServicePickerProps) {
  const { services, loading, selected, onSelect } = props;
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState(!selected);
  const [tab, setTab] = useState(ALL);

  if (selected && !open)
    return (
      <div className="grid gap-2">
        <span className={LEGEND}>
          Service
          <Star />
        </span>
        <div className="flex items-center gap-3 rounded-2xl border-2 border-rose-dark bg-blush/40 p-3">
          <span
            aria-hidden="true"
            className="flex size-10 shrink-0 items-center justify-center rounded-full bg-rose-dark text-white"
          >
            <Icon name="scissors" size={18} />
          </span>
          <span className="grid min-w-0 flex-1">
            <span className="truncate font-semibold">{selected.name}</span>
            <span className="truncate text-sm text-ink-soft">
              {[
                selected.category,
                `${selected.durationMinutes} min`,
                formatPrice(selected.price, "en"),
              ]
                .filter(Boolean)
                .join(" · ")}
            </span>
          </span>
          <button
            type="button"
            className="min-h-11 shrink-0 rounded-full px-4 text-sm font-semibold text-rose-dark hover:bg-blush"
            onClick={() => setOpen(true)}
          >
            Change
          </button>
        </div>
      </div>
    );

  const term = search.trim().toLowerCase();
  const categories = [...new Set(services.map((s) => s.category ?? "Other"))];
  const matches = services.filter(
    (s) =>
      !term ||
      s.name.toLowerCase().includes(term) ||
      (s.category ?? "").toLowerCase().includes(term),
  );
  const shown = matches.filter(
    (s) => tab === ALL || (s.category ?? "Other") === tab,
  );
  const groups = [...new Set(shown.map((s) => s.category ?? "Other"))];
  const count = (category: string) =>
    matches.filter(
      (s) => category === ALL || (s.category ?? "Other") === category,
    ).length;

  return (
    <fieldset className="grid gap-3">
      <legend className={LEGEND}>
        Service
        <Star />
      </legend>
      <label className="group relative block">
        <span className="sr-only">Search services</span>
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 start-4 flex items-center text-rose-dark"
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            className="size-[18px]"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
          >
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-3.5-3.5" />
          </svg>
        </span>
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search a service or category…"
          className="min-h-12 w-full rounded-full border-2 border-transparent bg-cream ps-11 pe-4 text-sm shadow-inner transition placeholder:text-ink-soft/70 focus:border-rose-dark focus:bg-white focus:outline-none"
        />
      </label>
      <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 [scrollbar-width:none]">
        {[ALL, ...categories].map((category) => {
          const on = tab === category;
          const n = count(category);
          return (
            <button
              key={category}
              type="button"
              aria-pressed={on}
              disabled={n === 0}
              onClick={() => setTab(category)}
              className={`flex min-h-10 shrink-0 items-center gap-2 rounded-full px-4 text-sm font-semibold transition disabled:opacity-40 ${
                on ? "bg-rose-dark text-white" : "bg-sand hover:bg-blush"
              }`}
            >
              {category === ALL ? "All" : category}
              <span
                className={`rounded-full px-1.5 text-xs ${
                  on ? "bg-white/20" : "bg-white text-ink-soft"
                }`}
              >
                {n}
              </span>
            </button>
          );
        })}
      </div>
      <div className="max-h-96 overflow-y-auto rounded-2xl bg-cream/60 p-3 [scrollbar-width:thin]">
        {loading && (
          <p className="p-3 text-sm text-ink-soft">Loading services…</p>
        )}
        {!loading && shown.length === 0 && (
          <p className="p-6 text-center text-sm text-ink-soft">
            No service matches “{search.trim()}”.
          </p>
        )}
        {groups.map((group) => (
          <div key={group} className="mb-4 last:mb-0">
            {tab === ALL && (
              <p className="mb-2 flex items-center gap-2 px-1 text-xs font-semibold tracking-wide text-ink-soft uppercase">
                {group}
                <span className="h-px flex-1 bg-sand" />
              </p>
            )}
            <div className="grid gap-2 sm:grid-cols-2">
              {shown
                .filter((s) => (s.category ?? "Other") === group)
                .map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    aria-pressed={s.id === selected?.id}
                    onClick={() => {
                      onSelect(s.id);
                      setSearch("");
                      setOpen(false);
                    }}
                    className={`group/card flex items-center gap-3 rounded-2xl border-2 p-3 text-start transition ${
                      s.id === selected?.id
                        ? "border-rose-dark bg-blush"
                        : "border-transparent bg-white shadow-sm hover:-translate-y-0.5 hover:border-blush hover:shadow-md"
                    }`}
                  >
                    <CategoryIcon category={s.category} className="size-10" />
                    <span className="grid min-w-0 flex-1">
                      <span className="truncate text-sm font-semibold">
                        {s.name}
                      </span>
                      <span className="text-xs text-ink-soft">
                        {s.durationMinutes} min
                      </span>
                    </span>
                    <span className="shrink-0 rounded-full bg-blush px-2.5 py-1 text-sm font-semibold text-rose-dark">
                      {formatPrice(s.price, "en")}
                    </span>
                  </button>
                ))}
            </div>
          </div>
        ))}
      </div>
    </fieldset>
  );
}

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

interface DatePickerProps {
  /** The days that can be booked, "YYYY-MM-DD", in order. */
  readonly days: readonly string[];
  readonly value: string;
  readonly onChange: (day: string) => void;
}

/** A month calendar; only the days that can be booked can be picked. */
function DatePicker({ days, value, onChange }: DatePickerProps) {
  const first = days[0] ?? salonToday();
  const last = days.at(-1) ?? first;
  const [month, setMonth] = useState(
    () => `${(value || first).slice(0, 7)}-01`,
  );
  const open = new Set(days);
  const today = salonToday();

  // Monday-first grid: the 1st starts in its weekday column.
  const blanks = (Number(formatDay(month, "d")) + 6) % 7;
  const length = Number(
    formatDay(shiftDay(shiftDay(month, 1, "month"), -1, "day"), "D"),
  );
  const cells = Array.from({ length }, (_, i) => shiftDay(month, i, "day"));
  const canBack = month > first;
  const canNext = shiftDay(month, 1, "month") <= last;

  const arrow = (side: "left" | "right", enabled: boolean, label: string) => (
    <button
      type="button"
      aria-label={label}
      disabled={!enabled}
      onClick={() =>
        setMonth(shiftDay(month, side === "left" ? -1 : 1, "month"))
      }
      className="flex size-10 items-center justify-center rounded-full text-rose-dark transition hover:bg-blush disabled:invisible"
    >
      <Icon name={side} size={18} />
    </button>
  );

  return (
    <div className="max-w-sm rounded-2xl border-2 border-sand p-3">
      <div className="mb-2 flex items-center justify-between">
        {arrow("left", canBack, "Previous month")}
        <p className="font-semibold" aria-live="polite">
          {formatDay(month, "MMMM YYYY")}
        </p>
        {arrow("right", canNext, "Next month")}
      </div>
      <div className="grid grid-cols-7 gap-1 text-center">
        {WEEKDAYS.map((name) => (
          <span
            key={name}
            aria-hidden="true"
            className="pb-1 text-xs font-semibold text-ink-soft uppercase"
          >
            {name}
          </span>
        ))}
        {cells.map((cell, index) => {
          const bookable = open.has(cell);
          const chosen = cell === value;
          return (
            <button
              key={cell}
              type="button"
              disabled={!bookable}
              aria-pressed={chosen}
              aria-label={formatDay(cell, "dddd D MMMM")}
              onClick={() => onChange(cell)}
              style={index === 0 ? { gridColumnStart: blanks + 1 } : undefined}
              className={`relative mx-auto flex size-10 items-center justify-center rounded-full text-sm font-semibold transition ${
                chosen
                  ? "bg-rose-dark text-white"
                  : bookable
                    ? "hover:bg-blush"
                    : "cursor-not-allowed text-ink-soft/40"
              }`}
            >
              {formatDay(cell, "D")}
              {cell === today && !chosen && (
                <span
                  aria-hidden="true"
                  className="absolute bottom-1 size-1 rounded-full bg-rose-dark"
                />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
