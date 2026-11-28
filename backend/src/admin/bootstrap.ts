import {
  AdminModel,
  AdminTypeModel,
  RefreshTokenModel,
} from "../models/admin.model";
import { hashPassword } from "./auth.service";

interface FirstAdmin {
  readonly email: string;
  readonly password: string;
  readonly firstName: string;
  readonly lastName: string;
}

/**
 * Creates a super admin. An existing account is left unchanged unless
 * `resetPassword` is set. Returns what happened.
 */
export async function createSuperAdmin(
  admin: FirstAdmin,
  resetPassword = false,
): Promise<"created" | "reset" | "exists"> {
  const role = await AdminTypeModel.findOneAndUpdate(
    { name: "Super admin" },
    {
      $setOnInsert: {
        isSuper: true,
        privileges: [],
        isActive: true,
        isDeleted: false,
      },
    },
    { upsert: true, new: true },
  );
  const email = admin.email.toLowerCase();
  const existing = await AdminModel.findOne({ email });
  if (existing && !resetPassword) return "exists";

  const passwordHash = await hashPassword(admin.password);
  if (existing) {
    await AdminModel.updateOne(
      { _id: existing._id },
      { passwordHash, isActive: true, isDeleted: false, type: role._id },
    );
    await RefreshTokenModel.deleteMany({ admin: existing._id });
    return "reset";
  }
  const { firstName, lastName } = admin;
  await AdminModel.create({
    email,
    firstName,
    lastName,
    passwordHash,
    type: role._id,
  });
  return "created";
}
