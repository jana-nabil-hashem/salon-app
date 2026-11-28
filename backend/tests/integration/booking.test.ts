import request from "supertest";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createApp } from "../../src/app";
import { loadEnv } from "../../src/config/env";
import type { Mail } from "../../src/emails/mailer";
import { upcomingSalonDays } from "../../src/shared/format";
import { SLOT, stubDatabase } from "../factories/fake-database";

const env = loadEnv({
  NODE_ENV: "test",
  WEB_ORIGIN: "http://localhost:3001",
  DASHBOARD_ORIGIN: "http://localhost:5173",
  SUPABASE_URL: "http://database.test",
  SUPABASE_KEY: "test-key",
  OWNER_EMAIL: "owner@example.com",
});

const payload = {
  serviceId: 1,
  staffId: 2,
  start: SLOT,
  name: "Test Customer",
  phone: "70 000 000",
  email: "customer@example.com",
  locale: "ar",
};

function setup(mailer = vi.fn(async (_mail: Mail) => {})) {
  return { app: createApp(env, mailer), mailer };
}

afterEach(() => vi.unstubAllGlobals());

describe("booking lookups", () => {
  it("should return stylists and free times without caching", async () => {
    stubDatabase();
    const { app } = setup();
    const date = upcomingSalonDays(3)[2];

    const staff = await request(app).get("/api/v1/services/1/staff");
    const slots = await request(app).get(
      `/api/v1/availability?serviceId=1&staffId=2&date=${date}`,
    );

    expect(staff.body.data).toEqual([{ id: 2, name: "Sam", role: null }]);
    expect(slots.body.data).toEqual([{ start: SLOT }]);
    expect(slots.headers["cache-control"]).toBe("no-store");
  });

  it("should hide times that have already passed", async () => {
    stubDatabase({ slots: ["2020-01-01T09:00:00+00:00", SLOT] });
    const date = upcomingSalonDays(3)[2];

    const res = await request(setup().app).get(
      `/api/v1/availability?serviceId=1&staffId=2&date=${date}`,
    );

    expect(res.body.data).toEqual([{ start: SLOT }]);
  });

  it("should reject a date outside the booking window", async () => {
    const res = await request(setup().app).get(
      "/api/v1/availability?serviceId=1&staffId=2&date=2020-01-01",
    );

    expect(res.status).toBe(422);
  });
});

describe("POST /api/v1/bookings", () => {
  it("should save the booking and email the customer and owner", async () => {
    const database = stubDatabase();
    const { app, mailer } = setup();

    const res = await request(app).post("/api/v1/bookings").send(payload);

    expect(res.status).toBe(201);
    expect(res.body.data).toMatchObject({ serviceName: "Cut", price: 15 });
    expect(database.created).toEqual([
      {
        p_staff_id: 2,
        p_service_id: 1,
        p_start: SLOT,
        p_name: "Test Customer",
        p_phone: "70 000 000",
      },
    ]);
    const mails = mailer.mock.calls.map(([mail]) => mail);
    expect(mails.map((mail) => mail.to)).toEqual([
      "customer@example.com",
      "owner@example.com",
    ]);
    expect(mails[0]?.subject).toContain("تم تأكيد");
  });

  it("should still confirm the booking when email fails", async () => {
    stubDatabase();
    const failing = vi.fn(async (_mail: Mail) => {
      throw new Error("smtp down");
    });

    const res = await request(setup(failing).app)
      .post("/api/v1/bookings")
      .send(payload);

    expect(res.status).toBe(201);
  });

  it.each([
    ["an email list", { email: "a@example.com,b@example.com" }],
    ["a bad phone", { phone: "call me" }],
    ["a filled honeypot", { website: "spam.test" }],
  ])("should reject %s without saving or emailing", async (_label, change) => {
    const database = stubDatabase();
    const { app, mailer } = setup();

    const res = await request(app)
      .post("/api/v1/bookings")
      .send({ ...payload, ...change });

    expect(res.status).toBe(422);
    expect(database.created).toEqual([]);
    expect(mailer).not.toHaveBeenCalled();
  });

  it.each([
    ["the time is no longer free", { slots: [] }],
    ["the database refuses it", { createError: "slot_unavailable" }],
  ])("should return 409 when %s", async (_label, options) => {
    stubDatabase(options);
    const { app, mailer } = setup();

    const res = await request(app).post("/api/v1/bookings").send(payload);

    expect(res.status).toBe(409);
    expect(mailer).not.toHaveBeenCalled();
  });

  it("should not leak unexpected database errors", async () => {
    stubDatabase({ createError: "secret table detail" });

    const res = await request(setup().app)
      .post("/api/v1/bookings")
      .send(payload);

    expect(res.status).toBe(502);
    expect(res.text).not.toContain("secret table detail");
  });

  it("should limit repeated booking attempts", async () => {
    stubDatabase();
    const { app } = setup();
    const statuses: number[] = [];

    for (let attempt = 0; attempt < 11; attempt++) {
      const res = await request(app).post("/api/v1/bookings").send({});
      statuses.push(res.status);
    }

    expect(statuses.at(-1)).toBe(429);
  });
});
