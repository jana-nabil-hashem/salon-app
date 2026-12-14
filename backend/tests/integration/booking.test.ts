import request from "supertest";
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import { createApp } from "../../src/app";
import type { Mail } from "../../src/emails/mailer";
import { AdminModel, AdminTypeModel } from "../../src/models/admin.model";
import { BookingModel } from "../../src/models/booking.model";
import { SettingsModel } from "../../src/models/settings.model";
import { SlotLockModel } from "../../src/models/slot-lock.model";
import { StaffMemberModel } from "../../src/models/staff-member.model";
import { salonInstant } from "../../src/utils/slots";
import {
  nextWorkingDay,
  resetSalon,
  startTestDatabase,
} from "../factories/database";
import { testEnv } from "../factories/env";

const env = testEnv({ OWNER_EMAIL: "owner@example.com" });
const date = nextWorkingDay();
const at = (hour: number, minute = 0) =>
  new Date(salonInstant(date, hour * 60 + minute)).toISOString();

let stop: () => Promise<void>;
let ids: { serviceId: string; staffId: string };

beforeAll(async () => {
  stop = await startTestDatabase();
}, 600_000);
afterAll(async () => stop?.());
beforeEach(async () => {
  ids = await resetSalon();
});

function setup(mailer = vi.fn(async (_mail: Mail) => {})) {
  const app = createApp(env, mailer);
  const payload = {
    ...ids,
    start: at(10),
    name: "Test Customer",
    phone: "70 000 000",
    email: "customer@example.com",
    locale: "ar",
  };
  const book = (change: object = {}) =>
    request(app)
      .post("/api/v1/bookings")
      .send({ ...payload, ...change });
  const slots = async () => {
    const res = await request(app)
      .get("/api/v1/availability")
      .query({ ...ids, date });
    return (res.body.data as { start: string }[]).map((slot) => slot.start);
  };
  return { app, mailer, book, slots };
}

describe("catalog and lookups", () => {
  it("should fall back to English when Arabic text is missing", async () => {
    const res = await request(setup().app).get("/api/v1/catalog?lang=ar");

    expect(res.body.data.services[0]).toMatchObject({ name: "Cut", price: 15 });
    expect(res.body.data.team).toHaveLength(2);
  });

  it("should list only stylists who offer the service", async () => {
    const res = await request(setup().app).get(
      `/api/v1/services/${ids.serviceId}/staff`,
    );

    expect(res.body.data).toEqual([
      { id: ids.staffId, name: "Sam", role: "Hair" },
    ]);
  });

  it("should offer half-hour starts that finish by closing time", async () => {
    const slots = await setup().slots();

    expect(slots[0]).toBe(at(9));
    expect(slots.at(-1)).toBe(at(16));
    expect(slots).toHaveLength(15);
  });

  it("should offer nothing on holidays and hide time off", async () => {
    const { slots } = setup();
    await StaffMemberModel.updateOne(
      { _id: ids.staffId },
      { timeOff: [{ from: at(9), to: at(12) }] },
    );
    expect((await slots())[0]).toBe(at(12));

    await SettingsModel.updateOne({}, { holidays: [date] });
    expect(await slots()).toEqual([]);
  });

  it("should reject an ID that is not a database ID", async () => {
    const res = await request(setup().app).get("/api/v1/services/1/staff");

    expect(res.status).toBe(422);
  });
});

describe("POST /api/v1/bookings", () => {
  it("should save, reserve the time and email both people", async () => {
    const { book, slots, mailer } = setup();

    const res = await book();

    expect(res.status).toBe(201);
    const saved = await BookingModel.findOne().lean();
    expect(saved?.snapshot).toMatchObject({ serviceName: "Cut", price: 15 });
    expect(await SlotLockModel.countDocuments()).toBe(9);
    const free = await slots();
    expect(free).not.toContain(at(9, 30));
    expect(free).not.toContain(at(10, 30));
    expect(free).toContain(at(11));
    await vi.waitFor(async () => {
      const after = await BookingModel.findOne().lean();
      expect(after?.emailStatus).toBe("sent");
    });
    expect(mailer.mock.calls.map(([mail]) => mail.to)).toEqual([
      "customer@example.com",
      "owner@example.com",
    ]);
  });

  it("should also email the account of the stylist booked", async () => {
    const role = await AdminTypeModel.create({ name: "Stylist" });
    await AdminModel.create({
      email: "sam@example.com",
      firstName: "Sam",
      lastName: "Stylist",
      passwordHash: "x",
      type: role._id,
      staff: ids.staffId,
    });
    const { book, mailer } = setup();

    expect((await book()).status).toBe(201);

    await vi.waitFor(() => expect(mailer).toHaveBeenCalledTimes(3));
    const stylistMail = mailer.mock.calls
      .map(([mail]) => mail)
      .find((mail) => mail.to === "sam@example.com");
    expect(stylistMail?.subject).toBe("New booking with you: Test Customer");
    expect(stylistMail?.html).toContain("Hi Sam");
  });

  it("should let exactly one of many simultaneous requests win", async () => {
    const { book } = setup();

    const results = await Promise.all(Array.from({ length: 8 }, () => book()));

    const statuses = results.map((res) => res.status).sort();
    expect(statuses).toEqual([201, 409, 409, 409, 409, 409, 409, 409]);
    expect(await BookingModel.countDocuments()).toBe(1);
    expect(await SlotLockModel.countDocuments()).toBe(9);
  });

  it("should let only one of two overlapping times win", async () => {
    const { book } = setup();

    const results = await Promise.all([book(), book({ start: at(10, 30) })]);

    expect(results.map((res) => res.status).sort()).toEqual([201, 409]);
    expect(await BookingModel.countDocuments()).toBe(1);
  });

  it("should keep the booking and record a failed email", async () => {
    const failing = vi.fn(async (_mail: Mail) => {
      throw new Error("smtp down");
    });

    const res = await setup(failing).book();

    expect(res.status).toBe(201);
    await vi.waitFor(async () => {
      const saved = await BookingModel.findOne().lean();
      expect(saved?.emailStatus).toBe("failed");
    });
  });

  it.each([
    ["an email list", { email: "a@example.com,b@example.com" }],
    ["a bad phone", { phone: "call me" }],
    ["a filled honeypot", { website: "spam.test" }],
    ["a query operator as an ID", { staffId: { $ne: null } }],
    ["an unknown extra answer", { answers: { hacked: "yes" } }],
  ])("should reject %s without saving", async (_label, change) => {
    const { book, mailer } = setup();

    const res = await book(change);

    expect(res.status).toBe(422);
    expect(await BookingModel.countDocuments()).toBe(0);
    expect(mailer).not.toHaveBeenCalled();
  });

  it("should refuse a time outside working hours", async () => {
    const res = await setup().book({ start: at(7) });

    expect(res.status).toBe(409);
  });

  it("should limit repeated booking attempts", async () => {
    const { book } = setup();
    const statuses: number[] = [];

    for (let attempt = 0; attempt < 11; attempt++) {
      statuses.push((await book({ name: "" })).status);
    }

    expect(statuses.at(-1)).toBe(429);
  });
});
