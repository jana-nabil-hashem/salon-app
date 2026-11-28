import request from "supertest";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createApp } from "../../src/app";
import { loadEnv } from "../../src/config/env";

const base = {
  NODE_ENV: "test",
  WEB_ORIGIN: "http://localhost:3001",
  DASHBOARD_ORIGIN: "http://localhost:5173",
};
const configured = loadEnv({
  ...base,
  SUPABASE_URL: "http://database.test",
  SUPABASE_KEY: "test-key",
});

const reply = (rows: unknown, status = 200) =>
  new Response(JSON.stringify(rows), { status });

describe("GET /api/v1/catalog", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("should return services and active staff in the API shape", async () => {
    const fetchMock = vi.fn(async (url: URL) =>
      url.pathname.endsWith("/services")
        ? reply([
            {
              id: 1,
              name: "Cut",
              duration_minutes: 30,
              price: "15",
              category: null,
            },
          ])
        : reply([{ id: 2, name: "Stylist", role: "Hair" }]),
    );
    vi.stubGlobal("fetch", fetchMock);

    const res = await request(createApp(configured)).get("/api/v1/catalog");

    expect(res.status).toBe(200);
    expect(res.body.data).toEqual({
      services: [
        { id: 1, name: "Cut", durationMinutes: 30, price: 15, category: null },
      ],
      team: [{ id: 2, name: "Stylist", role: "Hair" }],
    });
    const urls = fetchMock.mock.calls.map(([url]) => url.search);
    expect(urls.some((query) => query.includes("active=eq.true"))).toBe(true);
  });

  it("should return 502 without leaking database details", async () => {
    vi.stubGlobal("fetch", async () =>
      reply({ message: "secret detail" }, 401),
    );

    const res = await request(createApp(configured)).get("/api/v1/catalog");

    expect(res.status).toBe(502);
    expect(res.text).not.toContain("secret detail");
  });

  it("should return 503 when Supabase is not configured", async () => {
    const env = loadEnv({ ...base, SUPABASE_URL: "", SUPABASE_KEY: "" });

    const res = await request(createApp(env)).get("/api/v1/catalog");

    expect(res.status).toBe(503);
  });
});
