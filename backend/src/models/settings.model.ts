import { model, Schema } from "mongoose";
import { type DayHours, dayHoursSchema } from "./common";

export interface SettingsDocument {
  /** Fixed value: there is exactly one settings document. */
  key: "salon";
  openingHours: DayHours[];
  /** Closed dates as "YYYY-MM-DD" in salon time. */
  holidays: string[];
  slotIntervalMinutes: number;
  minNoticeMinutes: number;
}

const settingsSchema = new Schema<SettingsDocument>(
  {
    key: { type: String, enum: ["salon"], required: true, unique: true },
    openingHours: [dayHoursSchema],
    holidays: [{ type: String, match: /^\d{4}-\d{2}-\d{2}$/ }],
    slotIntervalMinutes: { type: Number, default: 30, min: 5, max: 240 },
    minNoticeMinutes: { type: Number, default: 0, min: 0 },
  },
  { timestamps: true },
);

export const SettingsModel = model("Settings", settingsSchema);
