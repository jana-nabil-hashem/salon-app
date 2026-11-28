import cors from "cors";
import express, { type Express } from "express";
import { rateLimit } from "express-rate-limit";
import helmet from "helmet";
import type { Env } from "./config/env";
import { createMailer, type Mailer } from "./emails/mailer";
import { errorHandler, notFound } from "./middlewares/error-handler";
import { requestLog } from "./middlewares/request-log";
import { bookingRouter } from "./routes/booking.routes";
import { catalogRouter } from "./routes/catalog.routes";
import { healthRouter } from "./routes/health.routes";
import { createBookingService } from "./services/booking.service";
import { createCatalogSource } from "./services/catalog.service";

/** Builds the Express app without opening a port, so tests can use it directly. */
export function createApp(
  env: Env,
  mailer: Mailer | null = createMailer(env),
): Express {
  const app = express();

  app.use(requestLog);
  app.use(helmet());
  app.use(cors({ origin: [env.WEB_ORIGIN, env.DASHBOARD_ORIGIN] }));
  app.use(
    rateLimit({
      windowMs: 15 * 60 * 1000,
      limit: 300,
      standardHeaders: "draft-8",
      legacyHeaders: false,
      message: { success: false, message: "too_many_requests" },
    }),
  );
  app.use(express.json({ limit: "20kb" }));

  app.use("/api/v1/health", healthRouter);
  app.use("/api/v1/catalog", catalogRouter(createCatalogSource(env)));
  app.use("/api/v1", bookingRouter(createBookingService(env, mailer)));

  app.use(notFound);
  app.use(errorHandler);
  return app;
}
