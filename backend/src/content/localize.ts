import { Types } from "mongoose";
import { localize } from "../models/common";
import type { Locale } from "../shared/constants";

const isLocalized = (value: object): value is { en: string; ar?: string } =>
  "en" in value &&
  typeof value.en === "string" &&
  Object.keys(value).every((key) => key === "en" || key === "ar");

/** Replaces every { en, ar } text with one language and turns IDs into strings. */
export function localizeDeep(value: unknown, locale: Locale): unknown {
  if (Array.isArray(value))
    return value.map((item) => localizeDeep(item, locale));
  if (value instanceof Types.ObjectId) return String(value);
  if (!value || typeof value !== "object" || value instanceof Date)
    return value;
  if (isLocalized(value)) return localize(value, locale);
  return Object.fromEntries(
    Object.entries(value).map(([key, child]) => [
      key === "_id" ? "id" : key,
      localizeDeep(child, locale),
    ]),
  );
}
