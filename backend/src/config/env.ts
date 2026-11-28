import { z } from "zod";

const envSchema = z.object({
  NODE_ENV: z
    .enum(["development", "test", "production"])
    .default("development"),
  PORT: z.coerce.number().int().min(1).max(65535).default(4000),
  WEB_ORIGIN: z.url(),
  DASHBOARD_ORIGIN: z.url(),
});

export type Env = z.infer<typeof envSchema>;

/** Validates environment variables; throws an error naming (never printing) invalid ones. */
export function loadEnv(source: NodeJS.ProcessEnv = process.env): Env {
  const result = envSchema.safeParse(source);
  if (!result.success) {
    const names = result.error.issues.map((issue) => issue.path.join("."));
    throw new Error(
      `Missing or invalid env vars: ${[...new Set(names)].join(", ")}`,
    );
  }
  return result.data;
}
