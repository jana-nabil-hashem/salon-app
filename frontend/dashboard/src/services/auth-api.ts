import { z } from "zod";
import { config } from "@/lib/config";

const sessionSchema = z.object({
  accessToken: z.string(),
  admin: z.object({
    id: z.string(),
    email: z.string(),
    firstName: z.string(),
    lastName: z.string(),
    role: z.object({ name: z.string(), isSuper: z.boolean() }),
  }),
});

export type Session = z.infer<typeof sessionSchema>;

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
    signal: AbortSignal.timeout(15_000),
  }).catch(() => {
    throw new AuthError(0);
  });
  if (!response.ok) throw new AuthError(response.status);
  return response;
}

const readSession = async (response: Response): Promise<Session> =>
  z.object({ data: sessionSchema }).parse(await response.json()).data;

export const login = async (email: string, password: string) =>
  readSession(await post("login", { email, password }));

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
