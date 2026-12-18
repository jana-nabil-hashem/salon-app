"use client";

import { Field, Form, Formik } from "formik";
import { useLocale, useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { buttonStyles } from "@/components/ui/button-styles";
import { ApiError, createBooking } from "@/services/booking-api";
import { type BookingConfirmation, customerSchema } from "@/shared";
import { FormField } from "./form-field";

interface DetailsFormProps {
  readonly apiUrl: string;
  readonly choice: {
    serviceIds: readonly string[];
    staffId: string;
    start: string;
  };
  readonly summary: ReactNode;
  readonly onDone: (
    confirmation: BookingConfirmation,
    customer: { name: string; phone: string; email: string },
  ) => void;
  /** Phone and email already typed for the person booked before. */
  readonly contact?: { phone: string; email: string } | null;
  readonly onTaken: () => void;
}

const EMPTY = { name: "", phone: "", email: "", website: "" };

/** Validates with the same schema the backend uses. */
function validate(values: typeof EMPTY): Record<string, string> {
  const result = customerSchema.safeParse(values);
  if (result.success) return {};
  return Object.fromEntries(
    result.error.issues.map((issue) => [String(issue.path[0]), issue.message]),
  );
}

function errorKey(error: unknown): string {
  const status = error instanceof ApiError ? error.status : -1;
  if (status === 429) return "too_many";
  if (status === 422) return "invalid";
  // No reply: the booking may or may not have been saved.
  return status === 0 ? "unknown_result" : "failed";
}

export function DetailsForm(props: DetailsFormProps) {
  const t = useTranslations("booking");
  const locale = useLocale();

  return (
    <Formik
      initialValues={{ ...EMPTY, ...props.contact }}
      validate={validate}
      validateOnChange={false}
      onSubmit={async (values, { setStatus }) => {
        setStatus(undefined);
        try {
          const customer = customerSchema.parse({ ...values, locale });
          const request = { ...customer, ...props.choice };
          props.onDone(
            await createBooking(props.apiUrl, {
              ...request,
              website: values.website,
            }),
            customer,
          );
        } catch (error) {
          if (error instanceof ApiError && error.status === 409) {
            props.onTaken();
          } else setStatus(errorKey(error));
        }
      }}
    >
      {({ isSubmitting, status }) => (
        <Form noValidate className="animate-rise mt-8">
          <h2 className="text-lg font-semibold">{t("yourDetails")}</h2>
          <div className="mt-2 rounded-2xl bg-sand p-4 text-sm">
            {props.summary}
          </div>
          <div className="mt-4 grid gap-4">
            <FormField name="name" label={t("name")} autoComplete="name" />
            <FormField
              name="phone"
              label={t("phone")}
              type="tel"
              autoComplete="tel"
              dir="ltr"
            />
            <FormField
              name="email"
              label={t("email")}
              type="email"
              autoComplete="email"
              dir="ltr"
            />
          </div>
          {/* Honeypot: hidden from people, often filled in by bots. */}
          <Field
            name="website"
            tabIndex={-1}
            autoComplete="off"
            aria-hidden="true"
            className="hidden"
          />
          {status && (
            <p role="alert" className="mt-4 rounded-2xl bg-blush p-4">
              {t(`errors.${status}`)}
            </p>
          )}
          <button
            type="submit"
            disabled={isSubmitting}
            className={buttonStyles(
              "primary",
              "mt-6 w-full disabled:cursor-wait disabled:opacity-60",
            )}
          >
            {isSubmitting ? t("saving") : t("confirm")}
          </button>
        </Form>
      )}
    </Formik>
  );
}
