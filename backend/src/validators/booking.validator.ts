import { z } from "zod";
import { answersSchema } from "../content/form.service";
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

export const availabilitySchema = z.object({
  serviceId: id,
  staffId: staffChoice,
  date: z.iso
    .date()
    .refine(
      (day) => upcomingSalonDays(BOOKING_WINDOW_DAYS).includes(day),
      "date_out_of_range",
    ),
});

export const bookingSchema = customerSchema.extend({
  answers: answersSchema,
  serviceId: id,
  staffId: staffChoice,
  start: z
    .string()
    .max(40)
    .refine((value) => !Number.isNaN(Date.parse(value)), "start_invalid"),
  // Honeypot: people never see this field, so it must stay empty.
  website: z.string().max(0).optional(),
});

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
