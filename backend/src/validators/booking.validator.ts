import { z } from "zod";
import { answersSchema } from "../content/form.service";
import { MAX_GUESTS } from "../shared/booking";
import {
  BOOKING_WINDOW_DAYS,
  DEFAULT_LOCALE,
  LOCALES,
} from "../shared/constants";
import { upcomingSalonDays } from "../shared/format";
import { customerSchema } from "../shared/schemas";
import { AppError } from "../utils/app-error";

const id = z.string().regex(/^[a-f0-9]{24}$/i, "id_invalid");
/** A stylist's id, or "any" to let the salon pick whoever is free. */
export const ANY_STAFF = "any";
const staffChoice = id.or(z.literal(ANY_STAFF));

export const languageSchema = z.object({
  lang: z.enum(LOCALES).default(DEFAULT_LOCALE),
});

export const serviceParamsSchema = z.object({ serviceId: id });

/** At most this many services in one booking. */
export const MAX_SERVICES = 5;
const serviceList = z
  .array(id)
  .min(1, "invalid_choice")
  .max(MAX_SERVICES, "invalid_choice")
  .refine((ids) => new Set(ids).size === ids.length, "invalid_choice");

/** "a,b" in a query string, or one serviceId, as a list of ids. */
const servicesInQuery = {
  serviceId: id.optional(),
  serviceIds: z
    .string()
    .max(200)
    .transform((value) => value.split(",").filter(Boolean))
    .pipe(serviceList)
    .optional(),
};
const toServiceIds = <T extends { serviceId?: string; serviceIds?: string[] }>(
  value: T,
) => {
  const { serviceId, serviceIds, ...rest } = value;
  return { ...rest, serviceIds: serviceIds ?? (serviceId ? [serviceId] : []) };
};
const hasServices = (value: { serviceIds: string[] }) =>
  value.serviceIds.length > 0;

export const staffQuerySchema = z
  .object({ ...servicesInQuery, lang: z.enum(LOCALES).default(DEFAULT_LOCALE) })
  .transform(toServiceIds)
  .refine(hasServices, "invalid_choice");

/** A salon day inside the booking window. */
const availabilityDate = z.iso
  .date()
  .refine(
    (day) => upcomingSalonDays(BOOKING_WINDOW_DAYS).includes(day),
    "date_out_of_range",
  );

export const availabilitySchema = z
  .object({
    ...servicesInQuery,
    staffId: staffChoice,
    date: availabilityDate,
  })
  .transform(toServiceIds)
  .refine(hasServices, "invalid_choice");

export const bookingSchema = customerSchema
  .extend({
    answers: answersSchema,
    serviceId: id.optional(),
    serviceIds: serviceList.optional(),
    staffId: staffChoice,
    start: z
      .string()
      .max(40)
      .refine((value) => !Number.isNaN(Date.parse(value)), "start_invalid"),
    // Honeypot: people never see this field, so it must stay empty.
    website: z.string().max(0).optional(),
  })
  .transform(toServiceIds)
  .refine(hasServices, "invalid_choice");

export type BookingInput = z.output<typeof bookingSchema>;

/** Returns the validated input, or throws a 422 AppError listing invalid fields. */
export function validate<T extends z.ZodType>(
  schema: T,
  input: unknown,
): z.output<T> {
  const result = schema.safeParse(input ?? {});
  if (!result.success) {
    throw new AppError(
      "Validation error",
      422,
      result.error.issues.map((issue) => ({
        field: issue.path.join("."),
        message: issue.message,
      })),
    );
  }
  return result.data;
}

const guestSchema = z.object({
  serviceIds: serviceList,
  staffId: staffChoice,
  /** Optional for the guests; the first person is the customer herself. */
  name: z.string().trim().max(80).optional(),
});

/** A day of free times for a group; guests as "id,id:staff|id:staff". */
export const groupAvailabilitySchema = z.object({
  date: availabilityDate,
  guests: z
    .string()
    .max(1000)
    .transform((value) =>
      value.split("|").map((guest) => {
        const [ids = "", staffId = ""] = guest.split(":");
        return { serviceIds: ids.split(",").filter(Boolean), staffId };
      }),
    )
    .pipe(z.array(guestSchema).min(2).max(MAX_GUESTS)),
});

export const groupBookingSchema = customerSchema.extend({
  answers: answersSchema,
  guests: z.array(guestSchema).min(2, "invalid_choice").max(MAX_GUESTS),
  start: z
    .string()
    .max(40)
    .refine((value) => !Number.isNaN(Date.parse(value)), "start_invalid"),
  website: z.string().max(0).optional(),
});

export type GroupGuest = z.output<typeof guestSchema>;
export type GroupBookingInput = z.output<typeof groupBookingSchema>;
