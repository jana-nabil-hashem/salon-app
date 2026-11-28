import { useField } from "formik";
import { INPUT } from "@/components/ui/kit";
import type { WeekRow } from "@/lib/week";

// Monday first; the API numbers Sunday as 0.
const DAYS = [
  [1, "Monday"],
  [2, "Tuesday"],
  [3, "Wednesday"],
  [4, "Thursday"],
  [5, "Friday"],
  [6, "Saturday"],
  [0, "Sunday"],
] as const;

/** Opening or working hours for each weekday. The field holds 7 rows by day. */
export function WeekHours({ name }: { readonly name: string }) {
  const [{ value }, , helpers] = useField<WeekRow[]>(name);
  const update = (day: number, change: Partial<WeekRow>) =>
    helpers.setValue(
      value.map((row, index) => (index === day ? { ...row, ...change } : row)),
    );

  return (
    <ul className="grid gap-2">
      {DAYS.map(([day, label]) => {
        const row = value[day];
        if (!row) return null;
        return (
          <li
            key={day}
            className="grid grid-cols-2 items-center gap-2 sm:grid-cols-[9rem_1fr_1fr]"
          >
            <label className="col-span-2 flex min-h-11 items-center gap-2 text-sm sm:col-span-1">
              <input
                type="checkbox"
                className="h-5 w-5 accent-rose-dark"
                checked={row.open}
                onChange={(e) => update(day, { open: e.target.checked })}
              />
              {label}
            </label>
            {row.open ? (
              <>
                <input
                  type="time"
                  aria-label={`${label} from`}
                  className={INPUT}
                  value={row.opens}
                  onChange={(e) => update(day, { opens: e.target.value })}
                />
                <input
                  type="time"
                  aria-label={`${label} until`}
                  className={INPUT}
                  value={row.closes}
                  onChange={(e) => update(day, { closes: e.target.value })}
                />
              </>
            ) : (
              <span className="col-span-2 text-sm text-ink-soft">Closed</span>
            )}
          </li>
        );
      })}
    </ul>
  );
}
