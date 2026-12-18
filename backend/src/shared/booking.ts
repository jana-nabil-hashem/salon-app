// The booking contract. frontend/website/src/shared/booking.ts must match it.
import type { StaffMember } from "./catalog";

export type ServiceStaff = readonly StaffMember[];

export interface Slot {
  readonly start: string;
}

/** What the customer sees after a booking is really saved. */
export interface BookingConfirmation {
  readonly serviceName: string;
  readonly staffName: string;
  readonly start: string;
  readonly durationMinutes: number;
  readonly price: number;
}

/** At most this many people in one group booking, the customer included. */
export const MAX_GUESTS = 5;

/** One person's part of a group booking. */
export interface GuestConfirmation extends BookingConfirmation {
  readonly guestName: string;
}

/** A group booking: everyone starts together, each with her own stylist. */
export interface GroupConfirmation {
  readonly start: string;
  readonly guests: readonly GuestConfirmation[];
}
