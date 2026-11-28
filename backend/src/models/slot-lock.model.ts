import { model, Schema, type Types } from "mongoose";

/** One reserved time segment of one stylist. */
export interface SlotLockDocument {
  staff: Types.ObjectId;
  segment: Date;
  booking: Types.ObjectId;
}

const slotLockSchema = new Schema<SlotLockDocument>({
  staff: { type: Schema.Types.ObjectId, required: true },
  segment: { type: Date, required: true },
  booking: { type: Schema.Types.ObjectId, required: true },
});

// This unique index is what makes double booking impossible.
slotLockSchema.index({ staff: 1, segment: 1 }, { unique: true });
slotLockSchema.index({ booking: 1 });

export const SlotLockModel = model("SlotLock", slotLockSchema);
