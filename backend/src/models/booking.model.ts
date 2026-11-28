import { model, Schema, type Types } from "mongoose";
import { LOCALES, type Locale } from "../shared/constants";

export const BOOKING_STATUSES = [
  "confirmed",
  "cancelled",
  "completed",
  "no_show",
] as const;
export type BookingStatus = (typeof BOOKING_STATUSES)[number];

export interface BookingDocument {
  _id: Types.ObjectId;
  service: Types.ObjectId;
  staff: Types.ObjectId;
  start: Date;
  end: Date;
  status: BookingStatus;
  customer: { name: string; phone: string; email: string; locale: Locale };
  /** Copied at booking time so later edits do not change history. */
  snapshot: {
    serviceName: string;
    staffName: string;
    price: number;
    durationMinutes: number;
  };
}

const text = { type: String, required: true } as const;

const bookingSchema = new Schema<BookingDocument>(
  {
    service: { type: Schema.Types.ObjectId, ref: "Service", required: true },
    staff: { type: Schema.Types.ObjectId, ref: "StaffMember", required: true },
    start: { type: Date, required: true },
    end: { type: Date, required: true },
    status: { type: String, enum: BOOKING_STATUSES, default: "confirmed" },
    customer: {
      name: text,
      phone: text,
      email: text,
      locale: { type: String, enum: LOCALES, required: true },
    },
    snapshot: {
      serviceName: text,
      staffName: text,
      price: { type: Number, required: true },
      durationMinutes: { type: Number, required: true },
    },
  },
  { timestamps: true },
);

bookingSchema.index({ staff: 1, start: 1 });
bookingSchema.index({ status: 1, start: 1 });

export const BookingModel = model("Booking", bookingSchema);
