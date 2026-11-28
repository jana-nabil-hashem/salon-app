import { resolve } from "node:path";
import cors from "cors";
import express, { type Express } from "express";
import { rateLimit } from "express-rate-limit";
import helmet from "helmet";
import { adminRouter } from "./admin";
import type { Env } from "./config/env";
import { publicContentRouter } from "./content/public.routes";
import { createMailer, type Mailer } from "./emails/mailer";
import { errorHandler, notFound } from "./middlewares/error-handler";
import { requestLog } from "./middlewares/request-log";
import { bookingRouter } from "./routes/booking.routes";
import { catalogRouter } from "./routes/catalog.routes";
import { healthRouter } from "./routes/health.routes";
import { createBookingService } from "./services/booking.service";

/** Builds the Express app without opening a port, so tests can use it directly. */
export function createApp(
  env: Env,
  mailer: Mailer | null = createMailer(env),
): Express {
  const app = express();

  app.use(requestLog);
  app.use(helmet());
  app.use(
    cors({
      origin: [env.WEB_ORIGIN, env.DASHBOARD_ORIGIN],
      // The CMS sign-in cookie needs credentials; origins stay an exact list.
      credentials: true,
    }),
  );

  // Uploaded images are shown by the website and CMS on other local ports.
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
  app.use(
    rateLimit({
      windowMs: 15 * 60 * 1000,
      // The website server refreshes content for all visitors from one address.
      limit: 3000,
      standardHeaders: "draft-8",
      legacyHeaders: false,
      message: { success: false, message: "too_many_requests" },
    }),
  );
  app.use(express.json({ limit: "20kb" }));

  app.use("/api/v1/health", healthRouter);
  app.use("/api/v1/catalog", catalogRouter);
  app.use("/api/v1", publicContentRouter(env, mailer));
  app.use("/api/v1", bookingRouter(bookings));

  app.use(notFound);
  app.use(errorHandler);
  return app;
}
