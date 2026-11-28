import request from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "../../src/app";
import { loadEnv } from "../../src/config/env";

const env = loadEnv({
  NODE_ENV: "test",
  WEB_ORIGIN: "http://localhost:3000",
  DASHBOARD_ORIGIN: "http://localhost:5173",
  MONGODB_URI: "mongodb://unused",
  JWT_SECRET: "test-secret-that-is-long-enough-123456",
});
const app = createApp(env);

describe("API foundation", () => {
  it("should report health with security headers and a request ID", async () => {
    const res = await request(app).get("/api/v1/health");

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ success: true, data: { status: "ok" } });
    expect(res.headers["content-security-policy"]).toBeDefined();
    expect(res.headers["x-request-id"]).toBeDefined();
  });

  it("should return a consistent 404", async () => {
    const res = await request(app).get("/api/v1/missing");

    expect(res.status).toBe(404);
    expect(res.body).toEqual({ success: false, message: "Not found" });
  });

  it("should reject malformed JSON without echoing it", async () => {
    const res = await request(app)
      .post("/api/v1/health")
      .set("Content-Type", "application/json")
      .send("{bad");

    expect(res.status).toBe(400);
    expect(res.body).toEqual({
      success: false,
      message: "Invalid request body",
    });
  });

  it("should allow only configured origins", async () => {
    const url = "/api/v1/health";
    const allowed = await request(app).get(url).set("Origin", env.WEB_ORIGIN);
    const denied = await request(app)
      .get(url)
      .set("Origin", "http://evil.test");

    expect(allowed.headers["access-control-allow-origin"]).toBe(env.WEB_ORIGIN);
    expect(denied.headers["access-control-allow-origin"]).toBeUndefined();
  });

  it("should name invalid env vars at startup", () => {
    expect(() => loadEnv({})).toThrow(/WEB_ORIGIN, DASHBOARD_ORIGIN/);
  });
});
