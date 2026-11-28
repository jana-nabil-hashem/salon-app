import { z } from "zod";
import { DEFAULT_LOCALE, LOCALES } from "./constants";

/** Converts Arabic-Indic and Persian digits to 0-9 so Arabic keyboards work. */
export function toAsciiDigits(value: string): string {
  return value.replace(/[\u0660-\u0669\u06f0-\u06f9]/g, (digit) =>
    String(digit.charCodeAt(0) & 0xf),
  );
}

/** Messages are stable keys, translated by each app. */
export const customerSchema = z.object({
  name: z.string().trim().min(2, "name_invalid").max(80, "name_invalid"),
  phone: z
    .string()
    .trim()
    .transform(toAsciiDigits)
    .pipe(
      z
        .string()
        .min(6, "phone_invalid")
        .max(20, "phone_invalid")
        .regex(/^\+?[0-9 ()-]+$/, "phone_invalid")
        .refine((v) => v.replace(/\D/g, "").length >= 6, "phone_invalid"),
    ),
  email: z
    .string()
    .trim()
    .max(254, "email_invalid")
    .pipe(z.email("email_invalid")),
  locale: z.enum(LOCALES).default(DEFAULT_LOCALE),
});

export type CustomerInput = z.input<typeof customerSchema>;
export type Customer = z.output<typeof customerSchema>;
