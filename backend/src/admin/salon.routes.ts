import { Router } from "express";
import { z } from "zod";
import {
  ContactMessageModel,
  FORM_KEYS,
  FormModel,
  MESSAGE_STATUSES,
} from "../models/form.model";
import { SettingsModel } from "../models/settings.model";
import { AppError } from "../utils/app-error";
import { validate } from "../validators/booking.validator";
import { logActivity, requirePermission } from "./auth.middleware";
import { idSchema, listSchema } from "./crud";
import { assertMediaExists } from "./media.service";
import { formSchema, settingsSchema } from "./schemas";

const formKey = z.object({ key: z.enum(FORM_KEYS) });

export function settingsRouter(): Router {
  const router = Router();
  router.use(requirePermission("settings"));

  router.get("/", async (_req, res) => {
    const data = await SettingsModel.findOne({ key: "salon" }).lean();
    res.json({ success: true, data });
  });
  router.patch("/", async (req, res) => {
    const input = validate(settingsSchema, req.body);
    await assertMediaExists(input);
    const data = await SettingsModel.findOneAndUpdate({ key: "salon" }, input, {
      new: true,
      upsert: true,
      runValidators: true,
    }).lean();
    await logActivity(req, res, "settings");
    res.json({ success: true, data });
  });
  return router;
}

export function formsRouter(): Router {
  const router = Router();
  router.use(requirePermission("forms"));

  router.get("/:key", async (req, res) => {
    const { key } = validate(formKey, req.params);
    const form = await FormModel.findOne({ key }).lean();
    res.json({ success: true, data: { key, fields: form?.fields ?? [] } });
  });
  router.put("/:key", async (req, res) => {
    const { key } = validate(formKey, req.params);
    const { fields } = validate(formSchema, req.body);
    await FormModel.updateOne(
      { key },
      { fields },
      { upsert: true, runValidators: true },
    );
    await logActivity(req, res, "forms", key);
    res.json({ success: true, data: { key, fields } });
  });
  return router;
}

export function messagesRouter(): Router {
  const router = Router();
  router.use(requirePermission("messages"));

  router.get("/", async (req, res) => {
    const { page, limit } = validate(listSchema, req.query);
    const filter = { isDeleted: false };
    const [data, total] = await Promise.all([
      ContactMessageModel.find(filter)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      ContactMessageModel.countDocuments(filter),
    ]);
    const totalPages = Math.ceil(total / limit);
    res.json({ success: true, data, meta: { page, limit, total, totalPages } });
  });
  router.patch("/:id", async (req, res) => {
    const { id } = validate(idSchema, req.params);
    const body = z.strictObject({ status: z.enum(MESSAGE_STATUSES) });
    const data = await ContactMessageModel.findOneAndUpdate(
      { _id: id, isDeleted: false },
      validate(body, req.body),
      { new: true },
    ).lean();
    if (!data) throw new AppError("Not found", 404);
    await logActivity(req, res, "messages", id);
    res.json({ success: true, data });
  });
  router.delete("/:id", async (req, res) => {
    const { id } = validate(idSchema, req.params);
    await ContactMessageModel.updateOne({ _id: id }, { isDeleted: true });
    await logActivity(req, res, "messages", id);
    res.status(204).end();
  });
  return router;
}
