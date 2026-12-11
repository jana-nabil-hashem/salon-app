import { Router } from "express";
import { z } from "zod";
import {
  ACTIONS,
  ActivityModel,
  AdminModel,
  AdminTypeModel,
  RESOURCES,
  RefreshTokenModel,
} from "../models/admin.model";
import { StaffMemberModel } from "../models/staff-member.model";
import { AppError } from "../utils/app-error";
import { validate } from "../validators/booking.validator";
import {
  currentAdmin,
  logActivity,
  requirePermission,
  requireSuperAdmin,
} from "./auth.middleware";
import { hashPassword } from "./auth.service";
import { conflictOnDuplicate, idSchema, listSchema } from "./crud";
import { objectId } from "./schemas";

const name = z.string().trim().min(1).max(80);
const adminSchema = z.strictObject({
  email: z.email().max(254),
  firstName: name,
  lastName: name,
  password: z.string().min(12, "Use at least 12 characters").max(72),
  type: objectId,
  // A stylist's account sees only this stylist's bookings; null for none.
  staff: objectId.nullable().optional(),
  isActive: z.boolean().optional(),
});
const flags = Object.fromEntries(
  ACTIONS.map((a) => [a, z.boolean()]),
) as Record<(typeof ACTIONS)[number], z.ZodBoolean>;
const roleSchema = z.strictObject({
  name,
  privileges: z.array(
    z.strictObject({ resource: z.enum(RESOURCES), ...flags }),
  ),
  isActive: z.boolean().optional(),
});

async function assertRole(id: string): Promise<void> {
  if (!(await AdminTypeModel.exists({ _id: id, isDeleted: false }))) {
    throw new AppError("Role not found", 422);
  }
}

async function assertStaff(id: string | null | undefined): Promise<void> {
  if (id && !(await StaffMemberModel.exists({ _id: id, isDeleted: false }))) {
    throw new AppError("Stylist not found", 422);
  }
}

/** Admin accounts: super admins only, so nobody can raise their own access. */
export function adminsRouter(): Router {
  const router = Router();
  router.use(requireSuperAdmin);

  router.get("/", async (_req, res) => {
    const data = await AdminModel.find({ isDeleted: false }).limit(200).lean();
    res.json({ success: true, data });
  });
  router.post("/", async (req, res) => {
    const { password, ...input } = validate(adminSchema, req.body);
    await assertRole(input.type);
    await assertStaff(input.staff);
    const created = await AdminModel.create({
      ...input,
      passwordHash: await hashPassword(password),
    }).catch(conflictOnDuplicate);
    const data = await AdminModel.findById(created._id).lean();
    await logActivity(req, res, "admins", String(created._id));
    res.status(201).json({ success: true, data });
  });
  router.patch("/:id", async (req, res) => {
    const { id } = validate(idSchema, req.params);
    const { password, ...input } = validate(adminSchema.partial(), req.body);
    if (
      id === currentAdmin(res).id &&
      (input.type || input.isActive === false)
    ) {
      throw new AppError(
        "You cannot change your own role or disable yourself",
        409,
      );
    }
    if (input.type) await assertRole(input.type);
    await assertStaff(input.staff);
    const data = await AdminModel.findOneAndUpdate(
      { _id: id, isDeleted: false },
      {
        ...input,
        ...(password && { passwordHash: await hashPassword(password) }),
      },
      { new: true, runValidators: true },
    )
      .lean()
      .catch(conflictOnDuplicate);
    if (!data) throw new AppError("Not found", 404);
    // A new password or a disabled account ends existing sessions.
    if (password || input.isActive === false) {
      await RefreshTokenModel.deleteMany({ admin: id });
    }
    await logActivity(req, res, "admins", id);
    res.json({ success: true, data });
  });
  router.delete("/:id", async (req, res) => {
    const { id } = validate(idSchema, req.params);
    if (id === currentAdmin(res).id) {
      throw new AppError("You cannot delete yourself", 409);
    }
    await AdminModel.updateOne(
      { _id: id },
      { isDeleted: true, isActive: false },
    );
    await RefreshTokenModel.deleteMany({ admin: id });
    await logActivity(req, res, "admins", id);
    res.status(204).end();
  });
  return router;
}

/** Roles and their permissions. The built-in super role cannot be changed. */
export function rolesRouter(): Router {
  const router = Router();
  router.use(requireSuperAdmin);

  router.get("/", async (_req, res) => {
    const data = await AdminTypeModel.find({ isDeleted: false }).lean();
    res.json({ success: true, data });
  });
  router.post("/", async (req, res) => {
    const data = await AdminTypeModel.create(
      validate(roleSchema, req.body),
    ).catch(conflictOnDuplicate);
    await logActivity(req, res, "roles", String(data._id));
    res.status(201).json({ success: true, data });
  });
  router.patch("/:id", async (req, res) => {
    const { id } = validate(idSchema, req.params);
    const data = await AdminTypeModel.findOneAndUpdate(
      { _id: id, isSuper: false, isDeleted: false },
      validate(roleSchema.partial(), req.body),
      { new: true, runValidators: true },
    )
      .lean()
      .catch(conflictOnDuplicate);
    if (!data) throw new AppError("This role cannot be changed", 409);
    await logActivity(req, res, "roles", id);
    res.json({ success: true, data });
  });
  return router;
}

export function activityRouter(): Router {
  const router = Router();
  router.use(requirePermission("activity"));
  router.get("/", async (req, res) => {
    const { page, limit } = validate(listSchema, req.query);
    const [data, total] = await Promise.all([
      ActivityModel.find()
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .populate("admin", "firstName lastName")
        .lean(),
      ActivityModel.countDocuments(),
    ]);
    const totalPages = Math.ceil(total / limit);
    res.json({ success: true, data, meta: { page, limit, total, totalPages } });
  });
  return router;
}
