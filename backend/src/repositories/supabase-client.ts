import type { z } from "zod";

export interface SupabaseConfig {
  readonly url: string;
  readonly key: string;
}

/** A non-2xx database reply. `detail` is for matching only: never send or log it. */
export class DatabaseError extends Error {
  readonly status: number;
  readonly detail: string;

  constructor(status: number, detail: string) {
    super(`Database responded ${status}`);
    this.name = "DatabaseError";
    this.status = status;
    this.detail = detail;
  }
}

/** Calls the Supabase REST API; a `body` makes it a POST (used for functions). */
export async function supabaseRequest(
  config: SupabaseConfig,
  path: string,
  body?: Record<string, unknown>,
): Promise<string> {
  const response = await fetch(new URL(`/rest/v1/${path}`, config.url), {
    method: body ? "POST" : "GET",
    headers: {
      apikey: config.key,
      ...(body && { "Content-Type": "application/json" }),
    },
    ...(body && { body: JSON.stringify(body) }),
    signal: AbortSignal.timeout(8000),
  });
  const text = await response.text();
  if (!response.ok) throw new DatabaseError(response.status, text);
  return text;
}

/** Reads rows and validates their shape. */
export async function selectRows<T>(
  config: SupabaseConfig,
  path: string,
  schema: z.ZodType<T>,
  body?: Record<string, unknown>,
): Promise<T> {
  return schema.parse(JSON.parse(await supabaseRequest(config, path, body)));
}
