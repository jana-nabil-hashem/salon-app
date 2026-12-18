import { model, Schema, type Types } from "mongoose";
import { LOCALES, type Locale } from "../shared/constants";
import { type Answer, answerSchema } from "./form.model";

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
  answers: Answer[];
  emailStatus: "pending" | "sent" | "failed" | "off";
  /** SHA-256 of the secret in the customer's manage link. */
  manageTokenHash?: string;
  /** Set once the review request email went out. */
  reviewRequestedAt?: Date;
  /** Set once the "you missed your appointment" email went out. */
  missedNoticeAt?: Date;
  /** Set once the reminder, the day before, went out. */
  reminderSentAt?: Date;
  /** Bookings made together for a group share this id. */
  group?: Types.ObjectId;
  createdAt?: Date;
  customer: { name: string; phone: string; email: string; locale: Locale };
  /** Every service, when several were booked together, one after another. */
  items?: {
    service: Types.ObjectId;
    name: string;
    price: number;
    durationMinutes: number;
  }[];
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
    answers: [answerSchema],
    items: {
      type: [
        {
          _id: false,
          service: {
            type: Schema.Types.ObjectId,
            ref: "Service",
            required: true,
          },
          name: { type: String, required: true },
          price: { type: Number, required: true },
          durationMinutes: { type: Number, required: true },
        },
      ],
      default: undefined,
    },
    emailStatus: {
      type: String,
      enum: ["pending", "sent", "failed", "off"],
      default: "pending",
    },
    manageTokenHash: { type: String, select: false },
    reviewRequestedAt: Date,
    missedNoticeAt: Date,
    reminderSentAt: Date,
    group: { type: Schema.Types.ObjectId, index: true },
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
bookingSchema.index({ manageTokenHash: 1 }, { unique: true, sparse: true });

export const BookingModel = model("Booking", bookingSchema);
