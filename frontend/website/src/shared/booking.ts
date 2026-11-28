import { z } from "zod";

// Must match backend/src/shared/booking.ts.
export const slotSchema = z.object({ start: z.string() });

export const confirmationSchema = z.object({
  serviceName: z.string(),
  staffName: z.string(),
  start: z.string(),
  durationMinutes: z.number(),
  price: z.number(),
});

export type Slot = z.infer<typeof slotSchema>;
export type BookingConfirmation = z.infer<typeof confirmationSchema>;
