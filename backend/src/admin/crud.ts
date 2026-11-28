import { Router } from "express";
import type { Model } from "mongoose";
import { z } from "zod";
import type { Resource } from "../models/admin.model";
import { AppError } from "../utils/app-error";
import { escapeRegex } from "../utils/text";
import { validate } from "../validators/booking.validator";
import { logActivity, requirePermission } from "./auth.middleware";
import { assertMediaExists } from "./media.service";
import { objectId } from "./schemas";

export const listSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  term: z.string().trim().max(100).optional(),
});
export const idSchema = z.object({ id: objectId });

export interface CrudOptions {
  readonly resource: Resource;
  // The Zod schema is the contract; the Mongoose model checks it again.
  // Generic over every content model; input is already checked by `schema`.
  // biome-ignore lint/suspicious/noExplicitAny: Model types are invariant
  readonly model: Model<any>;
  readonly schema: z.ZodObject;
  readonly searchFields: readonly string[];
  /** Throw to block deleting a record that is still needed. */
  readonly beforeDelete?: (id: string) => Promise<void>;
}

const notFound = () => new AppError("Not found", 404);

/** Turns a duplicate-key database error into a clear 409. */
export function conflictOnDuplicate(error: unknown): never {
  if (error instanceof Error && "code" in error && error.code === 11000) {
    throw new AppError("That name or link is already used", 409);
  }
  throw error;
}

/** Turns fields sent as null into removals, so no null is ever stored. */
function toUpdate(input: object) {
  const entries = Object.entries(input);
  const removed = entries.filter(([, value]) => value === null);
  return {
    $set: Object.fromEntries(entries.filter(([, value]) => value !== null)),
    ...(removed.length && {
      $unset: Object.fromEntries(removed.map(([key]) => [key, 1])),
    }),
  };
}

/** List, read, create, update and soft-delete routes for one CMS resource. */
export function crudRouter(options: CrudOptions): Router {
  const { model, resource, schema } = options;
  const router = Router();
  router.use(requirePermission(resource));

  router.get("/", async (req, res) => {
    const { page, limit, term } = validate(listSchema, req.query);
    const filter = {
      isDeleted: false,
      ...(term && {
        $or: options.searchFields.map((field) => ({
          [field]: { $regex: escapeRegex(term), $options: "i" },
        })),
      }),
    };
    const [data, total] = await Promise.all([
      model
        .find(filter)
        .sort({ order: 1, createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      model.countDocuments(filter),
    ]);
    const totalPages = Math.ceil(total / limit);
    res.json({ success: true, data, meta: { page, limit, total, totalPages } });
  });

  router.get("/:id", async (req, res) => {
    const { id } = validate(idSchema, req.params);
    const data = await model.findOne({ _id: id, isDeleted: false }).lean();
    if (!data) throw notFound();
    res.json({ success: true, data });
  });

  router.post("/", async (req, res) => {
    const input = validate(schema, req.body);
    await assertMediaExists(input);
    const filled = Object.fromEntries(
      Object.entries(input).filter(([, value]) => value !== null),
    );
    const created = await model.create(filled).catch(conflictOnDuplicate);
    await logActivity(req, res, resource, String(created._id));
    res.status(201).json({ success: true, data: created });
  });

  router.patch("/:id", async (req, res) => {
    const { id } = validate(idSchema, req.params);
    const input = validate(schema.partial(), req.body);
    await assertMediaExists(input);
    const data = await model
      .findOneAndUpdate({ _id: id, isDeleted: false }, toUpdate(input), {
        new: true,
        runValidators: true,
      })
      .lean()
      .catch(conflictOnDuplicate);
    if (!data) throw notFound();
    await logActivity(req, res, resource, id);
    res.json({ success: true, data });
  });

  router.delete("/:id", async (req, res) => {
    const { id } = validate(idSchema, req.params);
    await options.beforeDelete?.(id);
    const result = await model.updateOne(
      { _id: id, isDeleted: false },
      { isDeleted: true },
    );
    if (!result.matchedCount) throw notFound();
    await logActivity(req, res, resource, id);
    res.status(204).end();
  });

  return router;
}
