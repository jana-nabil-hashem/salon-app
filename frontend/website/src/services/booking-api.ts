import { z } from "zod";
import {
  type BookingConfirmation,
  type Customer,
  catalogResponseSchema,
  confirmationSchema,
  slotSchema,
} from "@/shared";

const staffSchema = catalogResponseSchema.shape.data.shape.team;
const slotsSchema = z.array(slotSchema);

/** A failed API call. `status` is 0 when the backend could not be reached. */
export class ApiError extends Error {
  readonly status: number;

  constructor(status: number) {
    super(`API request failed (${status})`);
    this.name = "ApiError";
    this.status = status;
  }
}

async function request<T>(
  url: string,
  schema: z.ZodType<T>,
  init?: RequestInit,
): Promise<T> {
  const response = await fetch(url, {
    ...init,
    cache: "no-store",
    signal: init?.signal ?? AbortSignal.timeout(20_000),
  }).catch(() => {
    throw new ApiError(0);
  });
  if (!response.ok) throw new ApiError(response.status);
  const body = z.object({ data: z.unknown() }).parse(await response.json());
  return schema.parse(body.data);
}

/** Active stylists who offer a service. */
export function fetchStaff(apiUrl: string, serviceId: string, lang: string) {
  const url = `${apiUrl}/api/v1/services/${serviceId}/staff?lang=${lang}`;
  return request(url, staffSchema);
}

/** Free start times for a stylist on one salon day. */
export function fetchSlots(
  apiUrl: string,
  params: { serviceId: string; staffId: string; date: string },
) {
  const query = new URLSearchParams({
    serviceId: params.serviceId,
    staffId: params.staffId,
    date: params.date,
  });
  return request(`${apiUrl}/api/v1/availability?${query}`, slotsSchema);
}

export interface BookingRequest extends Customer {
  readonly serviceId: string;
  readonly staffId: string;
  readonly start: string;
  readonly website: string;
}

/** Creates a booking and returns what the backend actually saved. */
export function createBooking(
  apiUrl: string,
  booking: BookingRequest,
): Promise<BookingConfirmation> {
  return request(`${apiUrl}/api/v1/bookings`, confirmationSchema, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(booking),
  });
}
