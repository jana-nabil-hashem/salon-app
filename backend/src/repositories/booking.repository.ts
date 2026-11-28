import { z } from "zod";
import type { Slot } from "../shared/booking";
import type { StaffMember } from "../shared/catalog";
import {
  type SupabaseConfig,
  selectRows,
  supabaseRequest,
} from "./supabase-client";

const staffLinkRows = z.array(
  z.object({
    staff: z.object({
      id: z.number(),
      name: z.string(),
      role: z.string().nullable(),
    }),
  }),
);
const slotRows = z.array(z.object({ slot_start: z.string() }));

export interface SlotQuery {
  readonly serviceId: number;
  readonly staffId: number;
  readonly date: string;
}

export interface NewBooking {
  readonly serviceId: number;
  readonly staffId: number;
  readonly start: string;
  readonly name: string;
  readonly phone: string;
}

/** Returns the active stylists who offer a service. */
export async function findServiceStaff(
  config: SupabaseConfig,
  serviceId: number,
): Promise<StaffMember[]> {
  // "!inner" drops links whose stylist is not active.
  const rows = await selectRows(
    config,
    `staff_services?select=staff!inner(id,name,role)&service_id=eq.${serviceId}&staff.active=eq.true`,
    staffLinkRows,
  );
  return rows.map((row) => row.staff);
}

/** Returns free start times from the database function. */
export async function findSlots(
  config: SupabaseConfig,
  query: SlotQuery,
): Promise<Slot[]> {
  const rows = await selectRows(config, "rpc/get_available_slots", slotRows, {
    p_staff_id: query.staffId,
    p_service_id: query.serviceId,
    p_date: query.date,
  });
  return rows.map((row) => ({ start: row.slot_start }));
}

/** Saves a booking through the database function. */
export async function insertBooking(
  config: SupabaseConfig,
  booking: NewBooking,
): Promise<void> {
  await supabaseRequest(config, "rpc/create_booking", {
    p_staff_id: booking.staffId,
    p_service_id: booking.serviceId,
    p_start: booking.start,
    p_name: booking.name,
    p_phone: booking.phone,
  });
}
