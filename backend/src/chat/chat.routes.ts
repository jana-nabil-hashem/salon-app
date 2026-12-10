import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import { z } from "zod";
import { LOCALES } from "../shared/constants";
import { validate } from "../validators/booking.validator";
import type { ChatService } from "./chat.service";

const chatSchema = z.object({
  lang: z.enum(LOCALES),
  messages: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        content: z.string().trim().min(1).max(1000),
      }),
    )
    .min(1)
    .max(20)
    .refine((list) => list[0]?.role === "user", "first_must_be_user")
    .refine((list) => list.at(-1)?.role === "user", "last_must_be_user"),
});

/** The website assistant. With AI each message costs money, so the limit is tight. */
export function chatRouter(service: ChatService): Router {
  const router = Router();
  const limit = rateLimit({
    windowMs: 60 * 60 * 1000,
    limit: 40,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: { success: false, message: "too_many_requests" },
  });

  router.get("/", (_req, res) => {
    res.json({ success: true, data: { enabled: true, mode: service.mode } });
  });
  router.post("/", limit, async (req, res) => {
    const { lang, messages } = validate(chatSchema, req.body);
    const reply = await service.reply(messages, lang);
    res.json({ success: true, data: { reply } });
  });
  return router;
}
