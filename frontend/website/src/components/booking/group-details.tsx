"use client";

import { Field, Form, Formik } from "formik";
import { useLocale, useTranslations } from "next-intl";
import { buttonStyles } from "@/components/ui/button-styles";
import {
  ApiError,
  createGroupBooking,
  type GroupGuest,
} from "@/services/booking-api";
import {
  customerSchema,
  formatDate,
  formatPrice,
  formatTime,
  type GroupConfirmation,
  type Locale,
} from "@/shared";
import { FormField } from "./form-field";

interface GroupDetailsProps {
  readonly apiUrl: string;
  readonly guests: readonly GroupGuest[];
  /** "You", "Guest 2"…, in the same order as the guests. */
  readonly labels: readonly string[];
  readonly start: string;
  readonly total: number;
  readonly onDone: (group: GroupConfirmation) => void;
  readonly onTaken: () => void;
}

interface Values {
  name: string;
  phone: string;
  email: string;
  website: string;
  guestNames: string[];
}

function validate(values: Values): Record<string, string> {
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

/** The customer's details, the guests' names, then one booking for all. */
export function GroupDetails(props: GroupDetailsProps) {
  const t = useTranslations("booking");
  const tg = useTranslations("group");
  const locale = useLocale() as Locale; // the layout allows only known locales
  const initial: Values = {
    name: "",
    phone: "",
    email: "",
    website: "",
    guestNames: props.guests.slice(1).map(() => ""),
  };

  return (
    <Formik
      initialValues={initial}
      validate={validate}
      validateOnChange={false}
      onSubmit={async (values, { setStatus }) => {
        setStatus(undefined);
        try {
          const customer = customerSchema.parse({ ...values, locale });
          const guests = props.guests.map((guest, index) => {
            const name = values.guestNames[index - 1]?.trim();
            return name ? { ...guest, name } : guest;
          });
          props.onDone(
            await createGroupBooking(props.apiUrl, {
              ...customer,
              guests,
              start: props.start,
              website: values.website,
            }),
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
          <dl className="mt-2 grid gap-1 rounded-2xl bg-sand p-4 text-sm">
            <div className="flex justify-between gap-3">
              <dt className="text-ink-soft">{t("when")}</dt>
              <dd className="text-end font-semibold">
                {formatDate(props.start, locale)} ·{" "}
                <bdi dir="ltr">{formatTime(props.start, locale)}</bdi>
              </dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-ink-soft">{tg("title")}</dt>
              <dd className="text-end font-semibold">
                {tg("people", { count: props.guests.length })}
              </dd>
            </div>
            <div className="flex justify-between gap-3 border-t border-white pt-1">
              <dt className="text-ink-soft">{t("total")}</dt>
              <dd className="text-end font-semibold">
                {formatPrice(props.total, locale)}
              </dd>
            </div>
          </dl>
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
          <fieldset className="mt-6 grid gap-3">
            <legend className="text-sm font-semibold">
              {tg("guestNames")}
            </legend>
            {props.labels.slice(1).map((label, index) => (
              <div key={label}>
                <label
                  htmlFor={`guest-${index}`}
                  className="text-sm text-ink-soft"
                >
                  {tg("guestName", { number: index + 2 })}
                </label>
                <Field
                  id={`guest-${index}`}
                  name={`guestNames.${index}`}
                  maxLength={80}
                  autoComplete="off"
                  placeholder={label}
                  className="mt-1 min-h-12 w-full rounded-2xl border-2 border-sand bg-white px-4 py-3 focus:border-rose-dark"
                />
              </div>
            ))}
          </fieldset>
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
