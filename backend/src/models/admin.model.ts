import { model, Schema, type Types } from "mongoose";

/** CMS areas. "admins" and "roles" are reserved for super admins. */
export const RESOURCES = [
  "bookings",
  "services",
  "staff",
  "pages",
  "media",
  "gallery",
  "testimonials",
  "faqs",
  "forms",
  "messages",
  "settings",
  "activity",
] as const;
export type Resource = (typeof RESOURCES)[number];

export const ACTIONS = ["read", "write", "update", "delete"] as const;
export type Action = (typeof ACTIONS)[number];

export type Privilege = { resource: Resource } & Record<Action, boolean>;

export interface AdminTypeDocument {
  _id: Types.ObjectId;
  name: string;
  isSuper: boolean;
  /** A demo role: read only, with customers' details hidden. */
  isDemo: boolean;
  privileges: Privilege[];
  isActive: boolean;
  isDeleted: boolean;
}

const flag = { type: Boolean, default: false };

const adminTypeSchema = new Schema<AdminTypeDocument>(
  {
    name: { type: String, required: true, unique: true, trim: true },
    isSuper: flag,
    isDemo: flag,
    privileges: [
      {
        _id: false,
        resource: { type: String, enum: RESOURCES, required: true },
        read: flag,
        write: flag,
        update: flag,
        delete: flag,
      },
    ],
    isActive: { type: Boolean, default: true },
    isDeleted: flag,
  },
  { timestamps: true },
);

export const AdminTypeModel = model("AdminType", adminTypeSchema);

export interface AdminDocument {
  _id: Types.ObjectId;
  email: string;
  firstName: string;
  lastName: string;
  passwordHash: string;
  type: Types.ObjectId;
  /** A stylist's account: it sees and manages only this stylist's bookings. */
  staff?: Types.ObjectId | null;
  isActive: boolean;
  isDeleted: boolean;
}

const adminSchema = new Schema<AdminDocument>(
  {
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    firstName: { type: String, required: true, trim: true },
    lastName: { type: String, required: true, trim: true },
    passwordHash: { type: String, required: true, select: false },
    type: { type: Schema.Types.ObjectId, ref: "AdminType", required: true },
    staff: { type: Schema.Types.ObjectId, ref: "StaffMember", default: null },
    isActive: { type: Boolean, default: true },
    isDeleted: flag,
  },
  { timestamps: true },
);

export const AdminModel = model("Admin", adminSchema);

const refreshTokenSchema = new Schema({
  // Only a hash is stored, so a database leak cannot be used to sign in.
  tokenHash: { type: String, required: true, unique: true },
  admin: { type: Schema.Types.ObjectId, ref: "Admin", required: true },
  expiresAt: { type: Date, required: true },
});
refreshTokenSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
refreshTokenSchema.index({ admin: 1 });

export const RefreshTokenModel = model("RefreshToken", refreshTokenSchema);

const activitySchema = new Schema(
  {
    admin: { type: Schema.Types.ObjectId, ref: "Admin", required: true },
    action: { type: String, required: true },
    resource: { type: String, required: true },
    targetId: String,
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);
activitySchema.index({ createdAt: -1 });

export const ActivityModel = model("ActivityLog", activitySchema);
