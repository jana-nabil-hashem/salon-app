import { z } from "zod";
import { config } from "@/lib/config";
import { queryClient } from "@/lib/query-client";
import { restoreSession, type Session } from "./auth-api";

/** A failed CMS request, with a message that can be shown to the admin. */
export class ApiError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

const failureSchema = z.object({
  message: z.string(),
  errors: z
    .array(z.object({ field: z.string(), message: z.string() }))
    .optional(),
});

async function toError(response: Response): Promise<ApiError> {
  const parsed = failureSchema.safeParse(
    await response.json().catch(() => null),
  );
  if (!parsed.success) return new ApiError(response.status, "Request failed");
  const details = parsed.data.errors
    ?.map((error) => `${error.field}: ${error.message}`)
    .join("; ");
  return new ApiError(
    response.status,
    details ? `${parsed.data.message}. ${details}` : parsed.data.message,
  );
}

const token = () =>
  queryClient.getQueryData<Session | null>(["session"])?.accessToken;

async function send(path: string, init: RequestInit): Promise<Response> {
  return fetch(`${config.apiUrl}/api/v1/admin/${path}`, {
    ...init,
    headers: { ...init.headers, Authorization: `Bearer ${token() ?? ""}` },
    signal: AbortSignal.timeout(30_000),
  }).catch(() => {
    throw new ApiError(
      0,
      "Cannot reach the backend. Check that it is running.",
    );
  });
}

/** Calls an admin route, renewing an expired session once. */
export async function adminRequest(
  path: string,
  init: RequestInit = {},
): Promise<unknown> {
  let response = await send(path, init);
  if (response.status === 401) {
    const session = await restoreSession();
    queryClient.setQueryData(["session"], session);
    if (session) response = await send(path, init);
  }
  if (!response.ok) throw await toError(response);
  return response.status === 204 ? null : response.json();
}

/** Builds the request options for a JSON body. */
export const json = (method: string, body: unknown): RequestInit => ({
  method,
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(body),
});
