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
import { useSession } from "@/features/auth/use-session";
import { staffSchema } from "@/features/team/staff-model";
import { salonDayStart } from "@/lib/format";
import { canOpen } from "@/services/auth-api";
import { useAdminList } from "@/services/resource";
import { bookingSchema, STATUS_LABELS } from "./booking-api";
import { BookingCard } from "./booking-card";

const FIELD = "grid gap-1 text-xs text-ink-soft";

/** Filters by one stylist, or by everyone with a role (such as Nail artist). */
function StaffFilters(props: {
  readonly staffId: string;
  readonly role: string;
  readonly onStaff: (value: string) => void;
  readonly onRole: (value: string) => void;
}) {
  const team = useAdminList("staff", staffSchema, { limit: "100" });
  const members = team.data?.data ?? [];
  const roles = [
    ...new Set(members.map((m) => m.role.en.trim()).filter(Boolean)),
  ].sort();

  return (
    <>
      <label className={FIELD}>
        Stylist
        <select
          className={INPUT}
          value={props.staffId}
          onChange={(e) => props.onStaff(e.target.value)}
        >
          <option value="">Everyone</option>
          {members.map((member) => (
            <option key={member._id} value={member._id}>
              {member.name.en || member.name.ar}
            </option>
          ))}
        </select>
      </label>
      <label className={FIELD}>
        Role
        <select
          className={INPUT}
          value={props.role}
          // One stylist already has one role, so a role clears the stylist.
          disabled={Boolean(props.staffId)}
          onChange={(e) => props.onRole(e.target.value)}
        >
          <option value="">All roles</option>
          {roles.map((role) => (
            <option key={role} value={role}>
              {role}
            </option>
          ))}
        </select>
      </label>
    </>
  );
}

export function BookingsPage() {
  // Filters live in the address, so they survive reload and can be shared.
  const [params, setParams] = useSearchParams();
  const read = (key: string) => params.get(key) ?? "";
  const [term, status, day] = [read("term"), read("status"), read("day")];
  const [staffId, role] = [read("staffId"), read("role")];
  const page = Number(read("page")) || 1;
  const { data: session } = useSession();
  // A stylist's account only ever gets her own bookings from the server.
  const ownOnly = Boolean(session?.admin.staffId);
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
  const staffFilters = !ownOnly && canOpen(session, "staff");
  const list = useAdminList("bookings", bookingSchema, {
    page: String(page),
    // Ten bookings a page, so the list stays short.
    limit: "10",
    term,
    status,
    staffId: ownOnly ? "" : staffId,
    role: ownOnly ? "" : role,
    from: day ? salonDayStart(day) : "",
    to: day ? salonDayStart(day, 1) : "",
  });

  return (
    <div className="animate-rise grid gap-4">
      <PageTitle title={ownOnly ? "My bookings" : "Bookings"}>
        <Link to="/bookings/new" className={PRIMARY}>
          New booking
        </Link>
      </PageTitle>
      <div
        className={`${CARD} grid gap-3 sm:grid-cols-2 sm:items-end ${
          // Every filter on one row on a wide screen.
          staffFilters
            ? "xl:grid-cols-[2fr_1fr_1fr_1fr_1fr_auto]"
            : "lg:grid-cols-[2fr_1fr_1fr_auto]"
        }`}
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
        {staffFilters && (
          <StaffFilters
            staffId={staffId}
            role={role}
            onStaff={(value) => set("staffId", value)}
            onRole={(value) => set("role", value)}
          />
        )}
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
