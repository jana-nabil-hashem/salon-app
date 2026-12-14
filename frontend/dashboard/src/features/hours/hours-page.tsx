import { useMutation } from "@tanstack/react-query";
import { Field, FieldArray, Form, Formik } from "formik";
import { z } from "zod";
import { TextField } from "@/components/form/text-field";
import { WeekHours } from "@/components/form/week-hours";
import {
  CARD,
  ErrorNote,
  Loading,
  OUTLINE,
  PageTitle,
  QUIET,
} from "@/components/ui/kit";
import { SaveBar } from "@/components/ui/save-bar";
import { dayHoursSchema, fromWeek, toWeek } from "@/lib/week";
import { adminRequest, json } from "@/services/api";
import { useAdminItem } from "@/services/resource";

const settingsSchema = z.object({
  openingHours: z.array(dayHoursSchema).default([]),
  holidays: z.array(z.string()).default([]),
  slotIntervalMinutes: z.number().default(30),
  minNoticeMinutes: z.number().default(0),
  highlights: z.array(z.string()).default([]),
});

/** Salon facts the website can show as badges, with their labels. */
const HIGHLIGHTS = [
  ["instant_confirmation", "Instant confirmation"],
  ["women_only", "Women only"],
  ["parking", "Parking available"],
  ["wifi", "Free Wi-Fi"],
  ["card_payment", "Card payments"],
  ["accessible", "Wheelchair accessible"],
  ["kids_welcome", "Kids welcome"],
  ["woman_owned", "Woman-owned"],
] as const;

const toForm = (settings: z.output<typeof settingsSchema>) => ({
  week: toWeek(settings.openingHours),
  holidays: settings.holidays.map((date) => ({ key: date, date })),
  slotIntervalMinutes: String(settings.slotIntervalMinutes),
  minNoticeMinutes: String(settings.minNoticeMinutes),
  highlights: settings.highlights,
});
type HoursForm = ReturnType<typeof toForm>;

function toBody(form: HoursForm) {
  const interval = Number(form.slotIntervalMinutes);
  const notice = Number(form.minNoticeMinutes);
  if (
    !Number.isInteger(interval) ||
    interval < 5 ||
    interval > 240 ||
    interval % 5
  ) {
    throw new Error(
      "Time between start times: 5 to 240 minutes, in steps of 5.",
    );
  }
  if (!Number.isInteger(notice) || notice < 0 || notice > 10_080) {
    throw new Error("Minimum notice: 0 to 10080 minutes.");
  }
  if (form.holidays.some((holiday) => !holiday.date)) {
    throw new Error("Choose a date for each closed day, or remove it.");
  }
  return {
    openingHours: fromWeek(form.week),
    holidays: [...new Set(form.holidays.map((holiday) => holiday.date))].sort(),
    slotIntervalMinutes: interval,
    minNoticeMinutes: notice,
    highlights: form.highlights,
  };
}

function HoursEditor({ initial }: { readonly initial: HoursForm }) {
  const save = useMutation({
    mutationFn: (form: HoursForm) =>
      adminRequest("settings", json("PATCH", toBody(form))),
  });

  return (
    <Formik
      initialValues={initial}
      onSubmit={async (values, { resetForm }) => {
        await save.mutateAsync(values).then(
          () => resetForm({ values }),
          () => {},
        );
      }}
    >
      {({ values, dirty, isSubmitting }) => (
        <Form className="grid gap-4">
          <section className={`${CARD} grid gap-3`}>
            <h2 className="font-semibold">Salon opening hours</h2>
            <WeekHours name="week" />
          </section>
          <section className={`${CARD} grid gap-3`}>
            <h2 className="font-semibold">Closed dates (holidays)</h2>
            <p className="text-sm text-ink-soft">
              No new bookings on these dates. Existing bookings are not
              cancelled.
            </p>
            <FieldArray name="holidays">
              {({ push, remove }) => (
                <div className="grid gap-2">
                  {values.holidays.map((holiday, index) => (
                    <div key={holiday.key} className="flex items-end gap-2">
                      <TextField
                        name={`holidays.${index}.date`}
                        label={`Closed date ${index + 1}`}
                        type="date"
                      />
                      <button
                        type="button"
                        className={QUIET}
                        onClick={() => remove(index)}
                      >
                        Remove
                      </button>
                    </div>
                  ))}
                  <button
                    type="button"
                    className={`${OUTLINE} justify-self-start`}
                    onClick={() => push({ key: crypto.randomUUID(), date: "" })}
                  >
                    Add closed date
                  </button>
                </div>
              )}
            </FieldArray>
          </section>
          <section className={`${CARD} grid gap-3`}>
            <h2 className="font-semibold">Highlights on the website</h2>
            <p className="text-sm text-ink-soft">
              Ticked facts appear as small badges on the home page.
            </p>
            <div className="grid gap-2 sm:grid-cols-2">
              {HIGHLIGHTS.map(([key, label]) => (
                <div key={key} className="flex items-center gap-2 text-sm">
                  <Field
                    id={`highlight-${key}`}
                    type="checkbox"
                    name="highlights"
                    value={key}
                    className="size-4 accent-rose-dark"
                  />
                  <label htmlFor={`highlight-${key}`}>{label}</label>
                </div>
              ))}
            </div>
          </section>
          <section className={`${CARD} grid gap-3 sm:grid-cols-2`}>
            <TextField
              name="slotIntervalMinutes"
              label="Minutes between start times"
              type="number"
              min={5}
              max={240}
              step={5}
            />
            <TextField
              name="minNoticeMinutes"
              label="Minimum notice before a booking (minutes)"
              type="number"
              min={0}
            />
          </section>
          <SaveBar
            dirty={dirty}
            saving={isSubmitting}
            saved={save.isSuccess && !dirty}
            error={save.error}
            check={() => toBody(values)}
          />
        </Form>
      )}
    </Formik>
  );
}

export function HoursPage() {
  const settings = useAdminItem("settings", settingsSchema);

  return (
    <div className="animate-rise">
      <PageTitle title="Hours" />
      {settings.isPending ? (
        <Loading />
      ) : settings.isError ? (
        <ErrorNote error={settings.error} />
      ) : (
        <HoursEditor initial={toForm(settings.data)} />
      )}
    </div>
  );
}
