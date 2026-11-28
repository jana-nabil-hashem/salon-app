import { z } from "zod";
import { localize } from "../models/common";
import {
  type Answer,
  type FormField,
  type FormKey,
  FormModel,
} from "../models/form.model";
import type { FieldError } from "../shared/api";
import type { Locale } from "../shared/constants";
import { toAsciiDigits } from "../shared/schemas";
import { AppError } from "../utils/app-error";

export type RawAnswers = Readonly<Record<string, string | boolean>>;

/** Zod shape of the extra answers a visitor may send. */
export const answersSchema = z
  .record(z.string().max(40), z.union([z.string().max(2000), z.boolean()]))
  .refine((value) => Object.keys(value).length <= 20, "Too many answers")
  .default({});

const visibleFields = async (key: FormKey): Promise<FormField[]> => {
  const form = await FormModel.findOne({ key }).lean();
  return form?.fields.filter((field) => field.visible) ?? [];
};

/** The extra fields of a form in one language, for the website. */
export async function publicForm(key: FormKey, locale: Locale) {
  return (await visibleFields(key)).map((field) => ({
    key: field.key,
    type: field.type,
    label: localize(field.label, locale),
    help: localize(field.help, locale) || null,
    required: field.required,
    options: field.options.map((option) => ({
      value: option.value,
      label: localize(option.label, locale),
    })),
  }));
}

function isValidValue(field: FormField, value: string): boolean {
  switch (field.type) {
    case "email":
      return z.email().safeParse(value).success;
    case "phone":
      return /^\+?[0-9 ()-]{6,20}$/.test(toAsciiDigits(value));
    case "date":
      return z.iso.date().safeParse(value).success;
    case "select":
      return field.options.some((option) => option.value === value);
    default:
      return value.length <= (field.type === "textarea" ? 2000 : 300);
  }
}

/**
 * Checks answers against the saved form definition. Returns them with their
 * labels, or throws a 422 AppError naming each invalid field.
 */
export async function checkAnswers(
  key: FormKey,
  raw: RawAnswers,
): Promise<Answer[]> {
  const fields = await visibleFields(key);
  const errors: FieldError[] = [];
  const answers: Answer[] = [];
  const fail = (field: string, message: string) =>
    errors.push({ field: `answers.${field}`, message });

  for (const name of Object.keys(raw)) {
    if (!fields.some((field) => field.key === name))
      fail(name, "unknown_field");
  }
  for (const field of fields) {
    const given = raw[field.key];
    const label = localize(field.label, "en");
    if (field.type === "checkbox") {
      if (field.required && given !== true) fail(field.key, "required");
      if (typeof given === "string") fail(field.key, "invalid");
      else if (given !== undefined) {
        answers.push({ key: field.key, label, value: given ? "Yes" : "No" });
      }
      continue;
    }
    const value = typeof given === "string" ? given.trim() : "";
    if (!value) {
      if (field.required) fail(field.key, "required");
    } else if (!isValidValue(field, value)) fail(field.key, "invalid");
    else {
      const option = field.options.find((item) => item.value === value);
      answers.push({
        key: field.key,
        label,
        value: option ? localize(option.label, "en") : value,
      });
    }
  }
  if (errors.length) throw new AppError("Validation error", 422, errors);
  return answers;
}
