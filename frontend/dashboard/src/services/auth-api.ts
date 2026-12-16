import { z } from "zod";
import { config } from "@/lib/config";

const sessionSchema = z.object({
  accessToken: z.string(),
  admin: z.object({
    id: z.string(),
    email: z.string(),
    firstName: z.string(),
    lastName: z.string(),
    role: z.object({
      name: z.string(),
      isSuper: z.boolean(),
      // A demo account: it can look around but every change is refused.
      isDemo: z.boolean().default(false),
      privileges: z
        .array(z.object({ resource: z.string(), read: z.boolean() }))
        .default([]),
    }),
    // Set for a stylist's account: the backend shows only her bookings.
    staffId: z.string().nullable().default(null),
  }),
});

export type Session = z.infer<typeof sessionSchema>;

/** Whether the signed-in account may open a CMS area ("super": owners only). */
export function canOpen(session: Session | null | undefined, area: string) {
  const role = session?.admin.role;
  if (!role) return false;
  if (role.isSuper) return true;
  if (area === "super") return false;
  return role.privileges.some((p) => p.resource === area && p.read);
}

/** A failed sign-in request. `status` is 0 when the backend is unreachable. */
export class AuthError extends Error {
  readonly status: number;

  constructor(status: number) {
    super(`Authentication failed (${status})`);
    this.name = "AuthError";
    this.status = status;
  }
}

async function post(path: string, body?: object): Promise<Response> {
  const response = await fetch(`${config.apiUrl}/api/v1/admin/auth/${path}`, {
    method: "POST",
    // Sends and receives the http-only refresh cookie.
    credentials: "include",
    ...(body && {
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }),
    // Generous: a slow database connection can make sign-in take a while.
    signal: AbortSignal.timeout(45_000),
  }).catch((error: unknown) => {
    // 408: the backend answered too slowly; 0: it could not be reached.
    const slow = error instanceof DOMException && error.name === "TimeoutError";
    throw new AuthError(slow ? 408 : 0);
  });
  if (!response.ok) throw new AuthError(response.status);
  return response;
}

const readSession = async (response: Response): Promise<Session> =>
  z.object({ data: sessionSchema }).parse(await response.json()).data;

export const login = async (email: string, password: string) =>
  readSession(await post("login", { email, password }));

/** Signs in to the read-only demo account. */
export const demoLogin = async () => readSession(await post("demo"));

/** Whether this backend has a demo account to try. */
export async function demoAvailable(): Promise<boolean> {
  const response = await fetch(`${config.apiUrl}/api/v1/admin/auth/demo`, {
    signal: AbortSignal.timeout(45_000),
  });
  if (!response.ok) return false;
  const body = z
    .object({ data: z.object({ available: z.boolean() }) })
    .parse(await response.json());
  return body.data.available;
}

let renewing: Promise<Session | null> | null = null;

/**
 * Restores the session from the cookie, or null when signed out. Calls made at
 * the same time share one request, because each refresh token works only once.
 */
export function restoreSession(): Promise<Session | null> {
  renewing ??= post("refresh")
    .then(readSession)
    .catch((error: unknown) => {
      if (error instanceof AuthError && error.status === 401) return null;
      throw error;
    })
    .finally(() => {
      renewing = null;
    });
  return renewing;
}

export async function logout(): Promise<void> {
  await post("logout");
}
