import { logger } from "../utils/logger";
import type { BookingService } from "./booking.service";

const EVERY_MINUTES = 10;

/**
 * Checks for reminders to send every few minutes while the API runs. The
 * keep-awake job keeps the free server up during the day, so a reminder may
 * go out a little late after a quiet night, never twice.
 */
export function startReminders(bookings: BookingService): () => void {
  const run = () => {
    bookings
      .sendDueReminders()
      .then((sent) => {
        if (sent) logger.info({ sent }, "Reminders sent");
      })
      .catch((error: unknown) =>
        logger.error({ err: error }, "Reminders failed"),
      );
  };
  const first = setTimeout(run, 30_000);
  const timer = setInterval(run, EVERY_MINUTES * 60_000);
  first.unref();
  timer.unref();
  return () => {
    clearTimeout(first);
    clearInterval(timer);
  };
}
