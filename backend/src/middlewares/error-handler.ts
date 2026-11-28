import type { ErrorRequestHandler, RequestHandler } from "express";
import type { ApiFailure } from "../shared";
import { AppError } from "../utils/app-error";
import { logger } from "../utils/logger";

/** Responds with a consistent 404 for unknown routes. */
export const notFound: RequestHandler = (_req, _res, next) => {
  next(new AppError("Not found", 404));
};

function toClientError(error: unknown): AppError | null {
  if (error instanceof AppError) return error;
  // Body parser errors carry a 4xx status; their messages may echo input.
  if (error instanceof Error && "status" in error) {
    if (error.status === 413)
      return new AppError("Request body is too large", 413);
    if (error.status === 400) return new AppError("Invalid request body", 400);
  }
  if (error instanceof Error && error.name === "MulterError") {
    return new AppError("The image must be one file up to 5 MB", 422);
  }
  if (error instanceof Error && error.name === "ValidationError") {
    return new AppError("Validation error", 422);
  }
  return null;
}

/** Sends safe errors to the client and logs unexpected ones. */
export const errorHandler: ErrorRequestHandler = (
  error: unknown,
  _req,
  res,
  next,
) => {
  if (res.headersSent) {
    next(error);
    return;
  }
  const known = toClientError(error);
  if (!known)
    logger.error(
      { requestId: res.locals.requestId, err: error },
      "Unexpected error",
    );

  const body: ApiFailure = {
    success: false,
    message: known?.message ?? "Something went wrong",
    ...(known?.errors && { errors: known.errors }),
  };
  res.status(known?.statusCode ?? 500).json(body);
};
