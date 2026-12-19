import { type Booking, customerLabel } from "@/features/bookings/booking-api";
import { formatDay, formatSalonTime, salonToday } from "@/lib/format";
import { type Placed, stylistColor } from "./calendar-model";

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const SHOWN = 3;

/** Six weeks; each day lists its first bookings and how many more it has. */
export function MonthGrid({
  days,
  month,
  items,
  onOpen,
  onDay,
}: {
  readonly days: readonly string[];
  readonly month: string;
  readonly items: readonly Placed[];
  readonly onOpen: (booking: Booking) => void;
  readonly onDay: (day: string) => void;
}) {
  const today = salonToday();

  return (
    <div className="overflow-hidden rounded-2xl border border-sand bg-white">
      <div className="grid grid-cols-7 border-b border-sand">
        {WEEKDAYS.map((name) => (
          <p
            key={name}
            className="py-2.5 text-center text-xs tracking-wide text-ink-soft uppercase"
          >
            {name}
          </p>
        ))}
      </div>
      <div className="grid grid-cols-7">
        {days.map((day, index) => {
          const own = items
            .filter((item) => item.day === day)
            .sort((a, b) => a.start - b.start);
          const outside = !day.startsWith(month);
          const isToday = day === today;
          return (
            <div
              key={day}
              className={`min-h-28 border-sand p-1.5 ${index % 7 ? "border-s" : ""} ${index >= 7 ? "border-t" : ""} ${outside ? "bg-cream/60" : ""}`}
            >
              <button
                type="button"
                onClick={() => onDay(day)}
                aria-label={`Open ${formatDay(day, "dddd D MMMM")}`}
                className={`mb-1 grid size-7 place-items-center rounded-full text-sm transition hover:bg-blush ${isToday ? "bg-rose-dark font-semibold text-white hover:bg-rose-deep" : outside ? "text-ink-soft/60" : ""}`}
              >
                {formatDay(day, "D")}
              </button>
              <ul className="grid gap-0.5">
                {own.slice(0, SHOWN).map(({ booking }) => {
                  const color = stylistColor(
                    booking.staff ?? booking.snapshot.staffName,
                  );
                  return (
                    <li key={booking._id}>
                      <button
                        type="button"
                        onClick={() => onOpen(booking)}
                        className="flex w-full items-center gap-1.5 truncate rounded px-1 py-0.5 text-start text-[11px] hover:bg-cream"
                        style={{
                          opacity: booking.status === "confirmed" ? 1 : 0.55,
                        }}
                      >
                        <span
                          aria-hidden="true"
                          className="size-1.5 shrink-0 rounded-full"
                          style={{ background: color.border }}
                        />
                        <span className="text-ink-soft">
                          {formatSalonTime(booking.start)}
                        </span>
                        <span className="truncate font-medium">
                          {customerLabel(booking)}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
              {own.length > SHOWN && (
                <button
                  type="button"
                  onClick={() => onDay(day)}
                  className="mt-0.5 px-1 text-[11px] font-semibold text-rose-dark hover:underline"
                >
                  +{own.length - SHOWN} more
                </button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
