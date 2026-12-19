import { useEffect, useState } from "react";
import { type Booking, customerLabel } from "@/features/bookings/booking-api";
import {
  formatDay,
  formatSalonTime,
  salonPosition,
  salonToday,
} from "@/lib/format";
import {
  arrangeLanes,
  DAY_END,
  DAY_START,
  HOUR_HEIGHT,
  type Placed,
  stylistColor,
  toClock,
} from "./calendar-model";

/** One column of the grid: a day (week view) or a stylist (day view). */
export interface Column {
  readonly key: string;
  readonly day: string;
  readonly title: string;
  readonly subtitle?: string;
  readonly staffId?: string;
  readonly items: Placed[];
}

const SLOT = 30;

function useNowMinutes() {
  const [now, setNow] = useState(() => salonPosition(new Date().toISOString()));
  useEffect(() => {
    const timer = setInterval(
      () => setNow(salonPosition(new Date().toISOString())),
      60_000,
    );
    return () => clearInterval(timer);
  }, []);
  return now;
}

/** Hours down the side, columns across, bookings as blocks at their times. */
export function TimeGrid({
  columns,
  onOpen,
  onAdd,
}: {
  readonly columns: readonly Column[];
  readonly onOpen: (booking: Booking) => void;
  readonly onAdd: (day: string, time: string, staffId?: string) => void;
}) {
  const now = useNowMinutes();
  const today = salonToday();
  const all = columns.flatMap((c) => c.items);
  const first = Math.min(
    DAY_START,
    ...all.map((i) => Math.floor(i.start / 60) * 60),
  );
  const last = Math.max(DAY_END, ...all.map((i) => Math.ceil(i.end / 60) * 60));
  const hours = Array.from(
    { length: (last - first) / 60 },
    (_, i) => first + i * 60,
  );
  const top = (minutes: number) => ((minutes - first) / 60) * HOUR_HEIGHT;
  const height = hours.length * HOUR_HEIGHT;
  const slots = Array.from(
    { length: (last - first) / SLOT },
    (_, i) => first + i * SLOT,
  );

  return (
    <div className="overflow-x-auto rounded-2xl border border-sand bg-white">
      <div
        className="grid"
        style={{
          gridTemplateColumns: `4rem repeat(${columns.length}, minmax(8.5rem, 1fr))`,
        }}
      >
        {/* Column headings */}
        <div className="sticky top-0 z-10 border-b border-sand bg-white" />
        {columns.map((column) => {
          const isToday = column.day === today;
          return (
            <div
              key={column.key}
              className="sticky top-0 z-10 border-b border-s border-sand bg-white px-2 py-3 text-center"
            >
              <p
                className={`text-xs tracking-wide uppercase ${isToday ? "font-semibold text-rose-dark" : "text-ink-soft"}`}
              >
                {column.subtitle}
              </p>
              <p
                className={`mt-0.5 font-semibold ${isToday && column.subtitle ? "mx-auto grid size-8 place-items-center rounded-full bg-rose-dark text-white" : ""}`}
              >
                {column.title}
              </p>
            </div>
          );
        })}

        {/* Hour labels */}
        <div className="relative" style={{ height }}>
          {hours.map((minutes) => (
            <span
              key={minutes}
              className="absolute end-2 -translate-y-1/2 text-[11px] text-ink-soft"
              style={{ top: top(minutes) }}
            >
              {minutes === first ? "" : toClock(minutes)}
            </span>
          ))}
        </div>

        {columns.map((column) => {
          const isToday = column.day === today;
          const past = column.day < today;
          return (
            <div
              key={column.key}
              className={`relative border-s border-sand ${isToday ? "bg-blush/20" : ""}`}
              style={{ height }}
            >
              {/* Hour and half-hour lines, and buttons to add a booking */}
              {slots.map((minutes) => {
                const label = `Add a booking on ${formatDay(column.day, "ddd D MMM")} at ${toClock(minutes)}${column.subtitle ? "" : ` with ${column.title}`}`;
                const inPast =
                  past || (isToday && minutes + SLOT <= now.minutes);
                return (
                  <button
                    key={minutes}
                    type="button"
                    disabled={inPast}
                    aria-label={label}
                    title={
                      inPast ? undefined : `Add booking at ${toClock(minutes)}`
                    }
                    onClick={() =>
                      onAdd(column.day, toClock(minutes), column.staffId)
                    }
                    className={`absolute inset-x-0 block border-t transition-colors enabled:hover:bg-blush/40 disabled:cursor-default ${minutes % 60 === 0 ? "border-sand" : "border-dashed border-sand/60"}`}
                    style={{
                      top: top(minutes),
                      height: (SLOT / 60) * HOUR_HEIGHT,
                    }}
                  />
                );
              })}

              {arrangeLanes(column.items).map((item) => (
                <BookingBlock
                  key={item.booking._id}
                  item={item}
                  top={top(item.start)}
                  onOpen={onOpen}
                />
              ))}

              {isToday && now.minutes >= first && now.minutes <= last && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 z-20 border-t-2 border-red-500"
                  style={{ top: top(now.minutes) }}
                >
                  <span className="absolute -start-1.5 -top-[5px] size-2 rounded-full bg-red-500" />
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function BookingBlock({
  item,
  top,
  onOpen,
}: {
  readonly item: Placed;
  readonly top: number;
  readonly onOpen: (booking: Booking) => void;
}) {
  const { booking } = item;
  const color = stylistColor(booking.staff ?? booking.snapshot.staffName);
  const height = Math.max(((item.end - item.start) / 60) * HOUR_HEIGHT, 22);
  const done = booking.status !== "confirmed";
  const short = height < 44;

  return (
    <button
      type="button"
      onClick={() => onOpen(booking)}
      className="absolute z-10 overflow-hidden rounded-md border-s-[3px] px-1.5 py-1 text-start text-xs leading-tight shadow-sm transition hover:z-30 hover:shadow-md focus-visible:z-30"
      style={{
        top: top + 1,
        height: height - 2,
        left: `calc(${(item.lane / item.lanes) * 100}% + 2px)`,
        width: `calc(${100 / item.lanes}% - 4px)`,
        background: color.bg,
        borderColor: color.border,
        color: color.text,
        opacity: done ? 0.6 : 1,
      }}
    >
      <span
        className={`block truncate font-semibold ${booking.status === "no_show" ? "line-through" : ""}`}
      >
        {short
          ? `${formatSalonTime(booking.start)} ${customerLabel(booking)}`
          : customerLabel(booking)}
      </span>
      {!short && (
        <>
          <span className="block truncate">{booking.snapshot.serviceName}</span>
          <span className="block truncate opacity-80">
            {formatSalonTime(booking.start)}–{formatSalonTime(booking.end)}
          </span>
        </>
      )}
    </button>
  );
}
