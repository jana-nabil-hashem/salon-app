import { resolve } from "node:path";
import Anthropic from "@anthropic-ai/sdk";
import cors from "cors";
import express, { type Express } from "express";
import { rateLimit } from "express-rate-limit";
import helmet from "helmet";
import { adminRouter } from "./admin";
import { findStoredImage } from "./admin/image-store";
import { chatRouter } from "./chat/chat.routes";
import { createChatService } from "./chat/chat.service";
import type { Env } from "./config/env";
import { publicContentRouter } from "./content/public.routes";
import { createMailer, type Mailer } from "./emails/mailer";
import { errorHandler, notFound } from "./middlewares/error-handler";
import { requestLog } from "./middlewares/request-log";
import { bookingRouter } from "./routes/booking.routes";
import { catalogRouter } from "./routes/catalog.routes";
import { healthRouter } from "./routes/health.routes";
import { manageRouter } from "./routes/manage.routes";
import { createBookingService } from "./services/booking.service";
import { createManageService } from "./services/manage.service";
import { ANY_STAFF } from "./validators/booking.validator";

/** Builds the Express app without opening a port, so tests can use it directly. */
export function createApp(
  env: Env,
  mailer: Mailer | null = createMailer(env),
): Express {
  const app = express();
  // Online the API runs behind the host's proxy: use the visitor's address
  // (from X-Forwarded-For) for rate limits.
  if (env.NODE_ENV === "production") app.set("trust proxy", 1);

  app.use(requestLog);
  app.use(helmet());
  app.use(
    cors({
      origin: [env.WEB_ORIGIN, env.DASHBOARD_ORIGIN],
      // The CMS sign-in cookie needs credentials; origins stay an exact list.
      credentials: true,
    }),
  );

  // Uploaded images are shown by the website and CMS on other domains.
  app.get("/uploads/:filename", async (req, res, next) => {
    const { filename } = req.params;
    if (!/^[a-f0-9-]+\.(jpg|png|webp)$/.test(filename)) return next();
    const image = await findStoredImage(filename);
    // Not in the database: maybe an older upload still on disk.
    if (!image) return next();
    res.set({
      "Content-Type": image.contentType,
      "Content-Length": String(image.length),
      // File names are never reused, so browsers may keep them for long.
      "Cache-Control": "public, max-age=2592000, immutable",
      ETag: image.etag,
      "Cross-Origin-Resource-Policy": "cross-origin",
    });
    if (req.headers["if-none-match"] === image.etag) {
      res.status(304).end();
      return;
    }
    image.open().on("error", next).pipe(res);
  });
  app.use(
    "/uploads",
    express.static(resolve(env.UPLOAD_DIR), {
      index: false,
      dotfiles: "deny",
      maxAge: "30d",
      immutable: true,
      setHeaders: (res) => {
        res.setHeader("Cross-Origin-Resource-Policy", "cross-origin");
      },
    }),
  );

  const bookings = createBookingService(env, mailer);
  // The CMS has its own, larger limits, so it is mounted first.
  app.use(
    "/api/v1/admin",
    express.json({ limit: "300kb" }),
    adminRouter(env, bookings),
  );
  // Reading content gets a far larger allowance than sending data. The
  // website server reads for every visitor, and behind the host's proxy it
  // can share one address with crawlers; at 3000 it was refused and the
  // website showed "This page cannot be loaded" even with the API awake.
  const isRead = (req: { method: string }) =>
    req.method === "GET" || req.method === "HEAD";
  app.use(
    rateLimit({
      windowMs: 15 * 60 * 1000,
      limit: 30_000,
      skip: (req) => !isRead(req),
      standardHeaders: "draft-8",
      legacyHeaders: false,
      message: { success: false, message: "too_many_requests" },
    }),
  );
  app.use(
    rateLimit({
      windowMs: 15 * 60 * 1000,
      limit: 3000,
      skip: isRead,
      standardHeaders: "draft-8",
      legacyHeaders: false,
      message: { success: false, message: "too_many_requests" },
    }),
  );
  app.use(express.json({ limit: "20kb" }));

  app.use("/api/v1/health", healthRouter);
  app.use("/api/v1/catalog", catalogRouter);
  const claude = env.ANTHROPIC_API_KEY
    ? new Anthropic({ apiKey: env.ANTHROPIC_API_KEY })
    : null;
  const chat = createChatService(claude, async (serviceId, date) =>
    (
      await bookings.slots({
        serviceIds: [serviceId],
        staffId: ANY_STAFF,
        date,
      })
    ).map((slot) => slot.start),
  );
  app.use("/api/v1/chat", chatRouter(chat));
  app.use("/api/v1", publicContentRouter(env, mailer));
  app.use(
    "/api/v1/bookings/manage",
    manageRouter(createManageService(bookings)),
  );
  app.use("/api/v1", bookingRouter(bookings));

  app.use(notFound);
  app.use(errorHandler);
  return app;
}
