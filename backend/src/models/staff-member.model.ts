import { model, Schema, type Types } from "mongoose";
import {
  type DayHours,
  dayHoursSchema,
  type LocalizedText,
  localizedSchema,
} from "./common";

export interface TimeOff {
  from: Date;
  to: Date;
  reason?: string;
}

export interface StaffMemberDocument {
  _id: Types.ObjectId;
  name: LocalizedText;
  role?: LocalizedText;
  bio?: LocalizedText;
  image?: string;
  services: Types.ObjectId[];
  weeklyHours: DayHours[];
  timeOff: TimeOff[];
  order: number;
  isActive: boolean;
  isDeleted: boolean;
  legacyId?: number;
}

const staffMemberSchema = new Schema<StaffMemberDocument>(
  {
    name: { type: localizedSchema, required: true },
    role: localizedSchema,
    bio: localizedSchema,
    image: String,
    services: [{ type: Schema.Types.ObjectId, ref: "Service" }],
    weeklyHours: [dayHoursSchema],
    timeOff: [
      {
        _id: false,
        from: { type: Date, required: true },
        to: { type: Date, required: true },
        reason: String,
      },
    ],
    order: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true },
    isDeleted: { type: Boolean, default: false },
    legacyId: { type: Number, unique: true, sparse: true },
  },
  { timestamps: true },
);

staffMemberSchema.index({ services: 1, isDeleted: 1, isActive: 1 });

export const StaffMemberModel = model("StaffMember", staffMemberSchema);
