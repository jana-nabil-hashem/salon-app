import { useField } from "formik";
import type { InputHTMLAttributes } from "react";
import { INPUT } from "@/components/ui/kit";

interface TextFieldProps extends InputHTMLAttributes<HTMLInputElement> {
  readonly name: string;
  readonly label: string;
}

/** A labelled Formik input. Number inputs keep their value as text. */
export function TextField({ label, ...props }: TextFieldProps) {
  const [field] = useField<string>(props.name);
  return (
    <div className="grid content-start gap-1 text-xs text-ink-soft">
      <label htmlFor={props.name}>{label}</label>
      <input
        {...props}
        {...field}
        id={props.name}
        className={INPUT}
        // Formik turns number inputs into numbers; keep the typed text.
        onChange={(event) =>
          field.onChange({
            target: {
              name: field.name,
              value: event.target.value,
              type: "text",
            },
          })
        }
      />
    </div>
  );
}

export function CheckField({
  name,
  label,
}: {
  readonly name: string;
  readonly label: string;
}) {
  const [field] = useField({ name, type: "checkbox" });
  return (
    <label className="flex min-h-11 items-center gap-3 text-sm font-semibold">
      <input type="checkbox" {...field} className="h-5 w-5 accent-rose-dark" />
      {label}
    </label>
  );
}
