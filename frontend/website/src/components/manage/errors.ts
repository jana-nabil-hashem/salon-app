import { ApiError } from "@/services/booking-api";

const KNOWN_ERRORS = [
  "slot_unavailable",
  "too_late_to_change",
  "already_reviewed",
  "comment_invalid",
] as const;

/** The translation key for a failed change. */
export function errorKey(error: unknown) {
  const code = error instanceof ApiError ? error.code : "";
  return (KNOWN_ERRORS as readonly string[]).includes(code)
    ? (code as (typeof KNOWN_ERRORS)[number])
    : "failed";
}
