import cors from "cors";
import express, { type Express } from "express";
import { rateLimit } from "express-rate-limit";
import helmet from "helmet";
import type { Env } from "./config/env";
import { errorHandler, notFound } from "./middlewares/error-handler";
import { requestLog } from "./middlewares/request-log";
import { catalogRouter } from "./routes/catalog.routes";
import { healthRouter } from "./routes/health.routes";
import { createCatalogSource } from "./services/catalog.service";

/** Builds the Express app without opening a port, so tests can use it directly. */
export function createApp(env: Env): Express {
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
      message: { success: false, message: "Too many requests" },
    }),
  );
  app.use(express.json({ limit: "20kb" }));

  app.use("/api/v1/health", healthRouter);
  app.use("/api/v1/catalog", catalogRouter(createCatalogSource(env)));

  app.use(notFound);
  app.use(errorHandler);
  return app;
}
