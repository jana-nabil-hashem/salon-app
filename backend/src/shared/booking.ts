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
