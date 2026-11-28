import { randomUUID } from "node:crypto";
import type { RequestHandler } from "express";
import { logger } from "../utils/logger";

/** Assigns a request ID and logs method, route, status and duration. */
export const requestLog: RequestHandler = (req, res, next) => {
  const requestId = randomUUID();
  const startedAt = performance.now();
  res.locals.requestId = requestId;
  res.setHeader("X-Request-Id", requestId);

  res.on("finish", () => {
    logger.info({
      requestId,
      method: req.method,
      // The route pattern, never the raw URL: URLs may carry tokens or personal data.
      route: req.route ? `${req.baseUrl}${req.route.path}` : "unmatched",
      status: res.statusCode,
      durationMs: Math.round(performance.now() - startedAt),
    });
  });
  next();
};
