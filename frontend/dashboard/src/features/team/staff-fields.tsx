import { FieldArray, useField, useFormikContext } from "formik";
import { TextField } from "@/components/form/text-field";
import { ErrorNote, Loading, OUTLINE, QUIET } from "@/components/ui/kit";
import { serviceSchema } from "@/features/services/service-model";
import { useAdminList } from "@/services/resource";
import type { StaffForm } from "./staff-model";

/** Which services this person offers. */
export function ServiceChoices() {
  const [{ value }, , helpers] = useField<string[]>("services");
  const list = useAdminList("services", serviceSchema, { limit: "100" });
  if (list.isPending) return <Loading />;
  if (list.isError) return <ErrorNote error={list.error} />;

  return (
    <fieldset>
      <legend className="text-sm font-semibold">Services offered</legend>
      <div className="mt-2 grid sm:grid-cols-2 lg:grid-cols-3">
        {list.data.data.map((service) => (
          <label
            key={service._id}
            className="flex min-h-11 items-center gap-2 text-sm"
          >
            <input
              type="checkbox"
              className="h-5 w-5 accent-rose-dark"
              checked={value.includes(service._id)}
              onChange={(e) =>
                helpers.setValue(
                  e.target.checked
                    ? [...value, service._id]
                    : value.filter((id) => id !== service._id),
                )
              }
            />
            {service.name.en}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/** Periods when this person cannot be booked, in salon time. */
export function TimeOffFields() {
  const { values } = useFormikContext<StaffForm>();

  return (
    <FieldArray name="timeOff">
      {({ push, remove }) => (
        <div className="grid gap-3">
          <p className="text-sm text-ink-soft">
            Times are salon time. Existing bookings are not cancelled by time
            off.
          </p>
          {values.timeOff.map((off, index) => (
            <fieldset
              key={off.key}
              className="grid gap-3 rounded-2xl bg-cream p-3 md:grid-cols-3"
            >
              <legend className="text-sm font-semibold">
                Time off {index + 1}
              </legend>
              <TextField
                name={`timeOff.${index}.from`}
                label="From"
                type="datetime-local"
              />
              <TextField
                name={`timeOff.${index}.to`}
                label="Until"
                type="datetime-local"
              />
              <TextField
                name={`timeOff.${index}.reason`}
                label="Reason (private)"
                maxLength={200}
              />
              <button
                type="button"
                className={`${QUIET} justify-self-start`}
                onClick={() => remove(index)}
              >
                Remove
              </button>
            </fieldset>
          ))}
          <button
            type="button"
            className={`${OUTLINE} justify-self-start`}
            onClick={() =>
              push({ key: crypto.randomUUID(), from: "", to: "", reason: "" })
            }
          >
            Add time off
          </button>
        </div>
      )}
    </FieldArray>
  );
}
