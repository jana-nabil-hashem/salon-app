import type { FieldError } from "@salon/shared";

/** An expected error whose message is safe to send to the client. */
export class AppError extends Error {
  readonly statusCode: number;
  readonly errors: readonly FieldError[] | undefined;

  constructor(
    message: string,
    statusCode: number,
    errors?: readonly FieldError[],
  ) {
    super(message);
    this.name = "AppError";
    this.statusCode = statusCode;
    this.errors = errors;
  }
}
