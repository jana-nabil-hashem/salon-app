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

/** At most this many people in one group booking, the customer included. */
export const MAX_GUESTS = 5;

export const groupConfirmationSchema = z.object({
  start: z.string(),
  guests: z.array(confirmationSchema.extend({ guestName: z.string() })),
});
export type GroupConfirmation = z.infer<typeof groupConfirmationSchema>;
export type GuestConfirmation = GroupConfirmation["guests"][number];
