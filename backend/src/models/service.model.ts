import { model, Schema, type Types } from "mongoose";
import { type LocalizedText, localizedSchema } from "./common";

export interface ServiceDocument {
  _id: Types.ObjectId;
  slug: string;
  name: LocalizedText;
  description?: LocalizedText;
  category?: LocalizedText;
  durationMinutes: number;
  price: number;
  /** A lower price while on offer; ignored unless below `price`. */
  salePrice?: number;
  /** Shown first and marked on the website. */
  featured: boolean;
  image?: string;
  order: number;
  isActive: boolean;
  isDeleted: boolean;
  /** ID in the previous database, so the import can run again safely. */
  legacyId?: number;
}

const serviceSchema = new Schema<ServiceDocument>(
  {
    slug: { type: String, required: true, unique: true, trim: true },
    name: { type: localizedSchema, required: true },
    description: localizedSchema,
    category: localizedSchema,
    durationMinutes: {
      type: Number,
      required: true,
      min: 5,
      max: 600,
      validate: {
        validator: (value: number) => value % 5 === 0,
        message: "Duration must be a multiple of 5 minutes",
      },
    },
    price: { type: Number, required: true, min: 0 },
    salePrice: { type: Number, min: 0 },
    featured: { type: Boolean, default: false },
    image: String,
    order: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true },
    isDeleted: { type: Boolean, default: false },
    legacyId: { type: Number, unique: true, sparse: true },
  },
  { timestamps: true },
);

serviceSchema.index({ isDeleted: 1, isActive: 1, order: 1 });

export const ServiceModel = model("Service", serviceSchema);

/** What a customer pays now, and the usual price when it is on offer. */
export function servicePrice(service: {
  price: number;
  salePrice?: number | null;
}): { price: number; originalPrice: number | null } {
  const sale = service.salePrice;
  return sale != null && sale < service.price
    ? { price: sale, originalPrice: service.price }
    : { price: service.price, originalPrice: null };
}
