import { Schema } from "mongoose";
import type { Locale } from "../shared/constants";

/** Text shown on the website. English is required; Arabic falls back to it. */
export interface LocalizedText {
  en: string;
  ar?: string;
}

export const localizedSchema = new Schema<LocalizedText>(
  {
    en: { type: String, required: true, trim: true },
    ar: { type: String, trim: true },
  },
  { _id: false },
);

export interface DayHours {
  /** 0 = Sunday ... 6 = Saturday */
  day: number;
  /** "HH:mm" in salon time */
  opens: string;
  closes: string;
}

const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

/** Opening or working hours; a weekday with no entry is closed. */
export const dayHoursSchema = new Schema<DayHours>(
  {
    day: { type: Number, required: true, min: 0, max: 6 },
    opens: { type: String, required: true, match: TIME },
    closes: { type: String, required: true, match: TIME },
  },
  { _id: false },
);

/** Returns the text in the requested language, or English when it is empty. */
export function localize(
  text: LocalizedText | null | undefined,
  locale: Locale,
): string {
  return text?.[locale] || text?.en || "";
}
