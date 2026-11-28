import { Router } from "express";
import multer from "multer";
import { z } from "zod";
import { MediaModel } from "../models/content.model";
import { AppError } from "../utils/app-error";
import { escapeRegex } from "../utils/text";
import { validate } from "../validators/booking.validator";
import { logActivity, requirePermission } from "./auth.middleware";
import { idSchema, listSchema } from "./crud";
import { deleteImage, MAX_UPLOAD_BYTES, saveImage } from "./media.service";
import { title } from "./schemas";

const altSchema = z.object({
  altEn: z.string().trim().max(200).optional(),
  altAr: z.string().trim().max(200).optional(),
});

/** Image library: list, upload, describe and delete. */
export function mediaRouter(directory: string): Router {
  const router = Router();
  // Held in memory so nothing reaches the disk before it is checked.
  const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: MAX_UPLOAD_BYTES, files: 1, fields: 4 },
  }).single("image");
  router.use(requirePermission("media"));

  router.get("/", async (req, res) => {
    const { page, limit, term } = validate(listSchema, req.query);
    const filter = term
      ? { originalName: { $regex: escapeRegex(term), $options: "i" } }
      : {};
    const [data, total] = await Promise.all([
      MediaModel.find(filter)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      MediaModel.countDocuments(filter),
    ]);
    const totalPages = Math.ceil(total / limit);
    res.json({ success: true, data, meta: { page, limit, total, totalPages } });
  });

  router.post("/", upload, async (req, res) => {
    if (!req.file) throw new AppError("Choose an image", 422);
    const { altEn, altAr } = validate(altSchema, req.body);
    const alt = altEn ? { en: altEn, ...(altAr && { ar: altAr }) } : undefined;
    const media = await saveImage(directory, req.file, alt);
    await logActivity(req, res, "media", String(media._id));
    res.status(201).json({ success: true, data: media });
  });

  router.patch("/:id", async (req, res) => {
    const { id } = validate(idSchema, req.params);
    const { alt } = validate(z.strictObject({ alt: title }), req.body);
    const data = await MediaModel.findByIdAndUpdate(id, { alt }, { new: true });
    if (!data) throw new AppError("Not found", 404);
    await logActivity(req, res, "media", id);
    res.json({ success: true, data });
  });

  router.delete("/:id", async (req, res) => {
    const { id } = validate(idSchema, req.params);
    await deleteImage(directory, id);
    await logActivity(req, res, "media", id);
    res.status(204).end();
  });

  return router;
}
