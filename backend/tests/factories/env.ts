import { type Env, loadEnv } from "../../src/config/env";

/** Safe settings for tests; nothing here connects to a real service. */
export function testEnv(extra: NodeJS.ProcessEnv = {}): Env {
  return loadEnv({
    NODE_ENV: "test",
    WEB_ORIGIN: "http://localhost:3001",
    DASHBOARD_ORIGIN: "http://localhost:5173",
    MONGODB_URI: "mongodb://unused",
    JWT_SECRET: "test-secret-that-is-long-enough-123456",
    ...extra,
  });
}
