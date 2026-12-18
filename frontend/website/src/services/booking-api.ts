import { z } from "zod";
import {
  type BookingConfirmation,
  type Customer,
  catalogResponseSchema,
  confirmationSchema,
  type GroupConfirmation,
  groupConfirmationSchema,
  slotSchema,
} from "@/shared";

const staffSchema = catalogResponseSchema.shape.data.shape.team;
const slotsSchema = z.array(slotSchema);

/** A failed API call. `status` is 0 when the backend could not be reached. */
export class ApiError extends Error {
  readonly status: number;
  /** The backend's reason, such as "slot_unavailable", when it gave one. */
  readonly code: string;

  constructor(status: number, code = "") {
    super(`API request failed (${status})`);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
  }
}

async function errorCode(response: Response): Promise<string> {
  const body = await response.json().catch(() => null);
  const parsed = z.object({ message: z.string() }).safeParse(body);
  return parsed.success ? parsed.data.message : "";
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
  if (!response.ok) {
    throw new ApiError(response.status, await errorCode(response));
  }
  if (response.status === 204) return schema.parse(null);
  const body = z.object({ data: z.unknown() }).parse(await response.json());
  return schema.parse(body.data);
}

/** Active stylists who offer a service. */
/** Stylists who do every one of the chosen services. */
export function fetchStaff(
  apiUrl: string,
  serviceIds: readonly string[],
  lang: string,
) {
  const query = new URLSearchParams({ serviceIds: serviceIds.join(","), lang });
  const url = `${apiUrl}/api/v1/staff-for?${query}`;
  return request(url, staffSchema);
}

/** Free start times for a stylist on one salon day. */
export function fetchSlots(
  apiUrl: string,
  params: { serviceIds: readonly string[]; staffId: string; date: string },
) {
  const query = new URLSearchParams({
    serviceIds: params.serviceIds.join(","),
    staffId: params.staffId,
    date: params.date,
  });
  return request(`${apiUrl}/api/v1/availability?${query}`, slotsSchema);
}

export interface BookingRequest extends Customer {
  readonly serviceIds: readonly string[];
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

/** One person in a group: her services and stylist (or "any"). */
export interface GroupGuest {
  readonly serviceIds: readonly string[];
  readonly staffId: string;
  readonly name?: string;
}

/** Times on one salon day when the whole group can start together. */
export function fetchGroupSlots(
  apiUrl: string,
  date: string,
  guests: readonly GroupGuest[],
) {
  const query = new URLSearchParams({
    date,
    guests: guests
      .map((guest) => `${guest.serviceIds.join(",")}:${guest.staffId}`)
      .join("|"),
  });
  return request(`${apiUrl}/api/v1/group-availability?${query}`, slotsSchema);
}

export interface GroupBookingRequest extends Customer {
  readonly guests: readonly GroupGuest[];
  readonly start: string;
  readonly website: string;
}

/** Books the whole group at once; all are saved or none. */
export function createGroupBooking(
  apiUrl: string,
  booking: GroupBookingRequest,
): Promise<GroupConfirmation> {
  return request(`${apiUrl}/api/v1/bookings/group`, groupConfirmationSchema, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(booking),
  });
}

export const managedBookingSchema = z.object({
  status: z.enum(["confirmed", "cancelled", "completed", "no_show"]),
  serviceName: z.string(),
  staffName: z.string(),
  start: z.string(),
  end: z.string(),
  price: z.number(),
  durationMinutes: z.number(),
  customerName: z.string(),
  changeUntil: z.string(),
  canChange: z.boolean(),
  canReview: z.boolean(),
  review: z.object({ rating: z.number(), comment: z.string() }).nullable(),
});
export type ManagedBooking = z.infer<typeof managedBookingSchema>;

const manageUrl = (apiUrl: string, token: string, path = "") =>
  `${apiUrl}/api/v1/bookings/manage/${encodeURIComponent(token)}${path}`;
const nothing = z.null();
const post = (body?: object): RequestInit => ({
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(body ?? {}),
});

/** The customer's booking, opened with the secret from her email. */
export const fetchManagedBooking = (
  apiUrl: string,
  token: string,
  lang: string,
) => request(manageUrl(apiUrl, token, `?lang=${lang}`), managedBookingSchema);

/** Free times to move the booking to, counting its own time as free. */
export const fetchManageSlots = (apiUrl: string, token: string, date: string) =>
  request(manageUrl(apiUrl, token, `/availability?date=${date}`), slotsSchema);

export const cancelManagedBooking = (apiUrl: string, token: string) =>
  request(manageUrl(apiUrl, token, "/cancel"), nothing, post());

export const moveManagedBooking = (
  apiUrl: string,
  token: string,
  start: string,
) => request(manageUrl(apiUrl, token, "/move"), nothing, post({ start }));

export const reviewManagedBooking = (
  apiUrl: string,
  token: string,
  review: { rating: number; comment: string },
) => request(manageUrl(apiUrl, token, "/review"), nothing, post(review));
