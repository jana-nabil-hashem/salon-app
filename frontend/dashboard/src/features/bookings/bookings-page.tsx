import { Link, useSearchParams } from "react-router";
import {
  CARD,
  ErrorNote,
  INPUT,
  Loading,
  PageTitle,
  PRIMARY,
  QUIET,
} from "@/components/ui/kit";
import { Pager } from "@/components/ui/list-kit";
import { salonDayStart } from "@/lib/format";
import { useAdminList } from "@/services/resource";
import { bookingSchema, STATUS_LABELS } from "./booking-api";
import { BookingCard } from "./booking-card";

const FIELD = "grid gap-1 text-xs text-ink-soft";

export function BookingsPage() {
  // Filters live in the address, so they survive reload and can be shared.
  const [params, setParams] = useSearchParams();
  const read = (key: string) => params.get(key) ?? "";
  const [term, status, day] = [read("term"), read("status"), read("day")];
  const page = Number(read("page")) || 1;
  const set = (key: string, value: string) =>
    setParams(
      (current) => {
        if (key !== "page") current.delete("page");
        if (value) current.set(key, value);
        else current.delete(key);
        return current;
      },
      { replace: true },
    );
  const list = useAdminList("bookings", bookingSchema, {
    page: String(page),
    term,
    status,
    from: day ? salonDayStart(day) : "",
    to: day ? salonDayStart(day, 1) : "",
  });

  return (
    <div className="animate-rise grid gap-4">
      <PageTitle title="Bookings">
        <Link to="/bookings/new" className={PRIMARY}>
          New booking
        </Link>
      </PageTitle>
      <div
        className={`${CARD} grid gap-3 md:grid-cols-[2fr_1fr_1fr_auto] md:items-end`}
      >
        <label className={FIELD}>
          Search name, phone or email
          <input
            type="search"
            className={INPUT}
            value={term}
            maxLength={100}
            onChange={(e) => set("term", e.target.value)}
          />
        </label>
        <label className={FIELD}>
          Status
          <select
            className={INPUT}
            value={status}
            onChange={(e) => set("status", e.target.value)}
          >
            <option value="">All</option>
            {Object.entries(STATUS_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <label className={FIELD}>
          Day
          <input
            type="date"
            className={INPUT}
            value={day}
            onChange={(e) => set("day", e.target.value)}
          />
        </label>
        <button
          type="button"
          className={QUIET}
          onClick={() => setParams({}, { replace: true })}
        >
          Clear
        </button>
      </div>
      {list.isPending ? (
        <Loading />
      ) : list.isError ? (
        <ErrorNote error={list.error} />
      ) : (
        <>
          <p className="text-sm text-ink-soft">
            {list.data.meta.total} bookings, latest appointment first. Times are
            salon time.
          </p>
          {list.data.data.length === 0 && (
            <p className={CARD}>No bookings match.</p>
          )}
          <ul className="grid gap-3">
            {list.data.data.map((booking) => (
              <BookingCard key={booking._id} booking={booking} />
            ))}
          </ul>
          <Pager
            page={page}
            totalPages={list.data.meta.totalPages}
            onChange={(next) => set("page", String(next))}
          />
        </>
      )}
    </div>
  );
}
