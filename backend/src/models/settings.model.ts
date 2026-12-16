import { model, Schema } from "mongoose";
import { DEFAULT_THEME, THEME_IDS, type ThemeId } from "../shared/themes";
import {
  type DayHours,
  dayHoursSchema,
  type LocalizedText,
  localizedSchema,
} from "./common";

export interface SettingsDocument {
  /** Fixed value: there is exactly one settings document. */
  key: "salon";
  openingHours: DayHours[];
  /** Closed dates as "YYYY-MM-DD" in salon time. */
  holidays: string[];
  slotIntervalMinutes: number;
  minNoticeMinutes: number;
  salonName?: LocalizedText;
  contact?: {
    phone?: string;
    whatsapp?: string;
    email?: string;
    address?: LocalizedText;
    mapUrl?: string;
  };
  social?: { instagram?: string; facebook?: string; tiktok?: string };
  logo?: string;
  /** Color preset of the website and dashboard. */
  theme: ThemeId;
  seoDescription?: LocalizedText;
  /** Facts shown as badges on the website, such as "parking". */
  highlights: Highlight[];
}

export const HIGHLIGHTS = [
  "instant_confirmation",
  "women_only",
  "parking",
  "wifi",
  "card_payment",
  "accessible",
  "kids_welcome",
  "woman_owned",
] as const;
export type Highlight = (typeof HIGHLIGHTS)[number];

const settingsSchema = new Schema<SettingsDocument>(
  {
    key: { type: String, enum: ["salon"], required: true, unique: true },
    openingHours: [dayHoursSchema],
    holidays: [{ type: String, match: /^\d{4}-\d{2}-\d{2}$/ }],
    slotIntervalMinutes: { type: Number, default: 30, min: 5, max: 240 },
    minNoticeMinutes: { type: Number, default: 0, min: 0 },
    salonName: localizedSchema,
    contact: {
      phone: String,
      whatsapp: String,
      email: String,
      address: localizedSchema,
      mapUrl: String,
    },
    social: { instagram: String, facebook: String, tiktok: String },
    logo: String,
    theme: { type: String, enum: THEME_IDS, default: DEFAULT_THEME },
    seoDescription: localizedSchema,
    highlights: [{ type: String, enum: HIGHLIGHTS }],
  },
  { timestamps: true },
);

export const SettingsModel = model("Settings", settingsSchema);
