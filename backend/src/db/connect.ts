import mongoose from "mongoose";
import { BookingModel } from "../models/booking.model";
import { ServiceModel } from "../models/service.model";
import { SettingsModel } from "../models/settings.model";
import { SlotLockModel } from "../models/slot-lock.model";
import { StaffMemberModel } from "../models/staff-member.model";

// User input reaches queries only after Zod validation has fixed its type.
mongoose.set("strictQuery", true);

/** Connects and waits for indexes, so the double-booking guard exists first. */
export async function connectDatabase(uri: string): Promise<void> {
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 10_000 });
  await Promise.all(
    [
      ServiceModel,
      StaffMemberModel,
      SettingsModel,
      BookingModel,
      SlotLockModel,
    ].map((model) => model.init()),
  );
}

export async function disconnectDatabase(): Promise<void> {
  await mongoose.disconnect();
}
