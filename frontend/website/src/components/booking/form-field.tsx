"use client";

import { useField } from "formik";
import { useTranslations } from "next-intl";
import type { InputHTMLAttributes } from "react";

interface FormFieldProps extends InputHTMLAttributes<HTMLInputElement> {
  readonly name: string;
  readonly label: string;
}

export function FormField({ label, ...props }: FormFieldProps) {
  const t = useTranslations("booking.errors");
  const [field, meta] = useField(props.name);
  const error = meta.touched ? meta.error : undefined;
  const errorId = `${props.name}-error`;

  return (
    <div>
      <label htmlFor={props.name} className="text-sm font-semibold">
        {label}
      </label>
      <input
        {...field}
        {...props}
        id={props.name}
        required
        aria-invalid={Boolean(error)}
        aria-describedby={error ? errorId : undefined}
        className="mt-1 min-h-12 w-full rounded-2xl border-2 border-sand bg-white px-4 py-3 focus:border-rose-dark aria-invalid:border-rose-dark"
      />
      {error && (
        <p id={errorId} className="mt-1 text-sm text-rose-deep">
          {t(error)}
        </p>
      )}
    </div>
  );
}
