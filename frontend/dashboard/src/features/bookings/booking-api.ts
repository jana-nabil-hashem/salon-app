import { useMutation, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import { config } from "@/lib/config";
import { adminRequest, json } from "@/services/api";

export const STATUS_LABELS = {
  confirmed: "Confirmed",
  completed: "Completed",
  cancelled: "Cancelled",
  no_show: "No-show",
} as const;
export type Status = keyof typeof STATUS_LABELS;

export const bookingSchema = z.object({
  _id: z.string(),
  staff: z.string().optional(),
  start: z.string(),
  end: z.string(),
  status: z.enum(["confirmed", "completed", "cancelled", "no_show"]),
  emailStatus: z.enum(["pending", "sent", "failed", "off"]).default("pending"),
  customer: z.object({
    name: z.string(),
    phone: z.string(),
    email: z.string(),
    locale: z.string(),
  }),
  snapshot: z.object({
    serviceName: z.string(),
    staffName: z.string(),
    price: z.number(),
    durationMinutes: z.number(),
  }),
  answers: z
    .array(z.object({ key: z.string(), label: z.string(), value: z.string() }))
    .default([]),
  /** Set when several people were booked together at the same time. */
  group: z.string().optional(),
  groupSize: z.number().optional(),
});
export type Booking = z.output<typeof bookingSchema>;

/** The customer name, marked when the booking is part of a group. */
export const customerLabel = (booking: Booking) =>
  booking.group ? `👥 ${booking.customer.name}` : booking.customer.name;

const useBookingMutation = <T>(run: (input: T) => Promise<unknown>) => {
  const client = useQueryClient();
  return useMutation({
    mutationFn: run,
    // Refresh even after an error: someone else may have changed the booking.
    onSettled: () => client.invalidateQueries({ queryKey: ["bookings"] }),
  });
};

export const useChangeStatus = () =>
  useBookingMutation(
    (input: { id: string; status: Exclude<Status, "confirmed"> }) =>
      adminRequest(
        `bookings/${input.id}`,
        json("PATCH", { status: input.status }),
      ),
  );

export const useResendEmail = () =>
  useBookingMutation((id: string) =>
    adminRequest(`bookings/${id}/resend-email`, { method: "POST" }),
  );

export interface NewBooking {
  serviceId: string;
  staffId: string;
  start: string;
  name: string;
  phone: string;
  email: string;
}

export const useCreateBooking = () =>
  useBookingMutation((booking: NewBooking) =>
    adminRequest("bookings", json("POST", booking)),
  );

/** Reads a public endpoint (the same free times customers see). */
export async function publicData<T>(
  path: string,
  schema: z.ZodType<T>,
): Promise<T> {
  const response = await fetch(`${config.apiUrl}/api/v1/${path}`, {
    cache: "no-store",
  });
  if (!response.ok) {
    throw new Error(`Could not load this (${response.status}). Try again.`);
  }
  return z
    .object({ data: z.unknown() })
    .transform((body) => schema.parse(body.data))
    .parse(await response.json());
}
