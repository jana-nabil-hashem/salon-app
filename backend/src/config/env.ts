import { z } from "zod";

// An empty line in .env ("KEY=") counts as not set.
const optional = <T extends z.ZodType>(schema: T) =>
  z.preprocess((value) => value || undefined, schema.optional());

const envSchema = z.object({
  NODE_ENV: z
    .enum(["development", "test", "production"])
    .default("development"),
  PORT: z.coerce.number().int().min(1).max(65535).default(4000),
  WEB_ORIGIN: z.url(),
  DASHBOARD_ORIGIN: z.url(),
  MONGODB_URI: z.string().regex(/^mongodb(\+srv)?:\/\//),
  GMAIL_USER: optional(z.email()),
  GMAIL_APP_PASSWORD: optional(z.string()),
  OWNER_EMAIL: optional(z.email()),
  // Brevo sends email over HTTPS, which works where SMTP ports are blocked
  // (such as Render's free plan). MAIL_FROM must be a sender verified in Brevo.
  BREVO_API_KEY: optional(z.string()),
  MAIL_FROM: optional(z.email()),
  JWT_SECRET: z.string().min(32),
  // The website chat assistant is off without it.
  ANTHROPIC_API_KEY: optional(z.string()),
  UPLOAD_DIR: z.string().default("public/uploads"),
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
