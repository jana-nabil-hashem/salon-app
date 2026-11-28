import mongoose from "mongoose";
import "../models/admin.model";
import "../models/booking.model";
import "../models/content.model";
import "../models/form.model";
import "../models/service.model";
import "../models/settings.model";
import "../models/slot-lock.model";
import "../models/staff-member.model";

// User input reaches queries only after Zod validation has fixed its type.
mongoose.set("strictQuery", true);

/** Connects and waits for indexes, so the double-booking guard exists first. */
export async function connectDatabase(uri: string): Promise<void> {
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 10_000 });
  await Promise.all(
    Object.values(mongoose.models).map((model) => model.init()),
  );
}

export async function disconnectDatabase(): Promise<void> {
  await mongoose.disconnect();
}
