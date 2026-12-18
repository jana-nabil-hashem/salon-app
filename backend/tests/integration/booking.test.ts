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
import { TestimonialModel } from "../../src/models/content.model";
import { ServiceModel } from "../../src/models/service.model";
import { SettingsModel } from "../../src/models/settings.model";
import { SlotLockModel } from "../../src/models/slot-lock.model";
import { StaffMemberModel } from "../../src/models/staff-member.model";
import { createBookingService } from "../../src/services/booking.service";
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
      { id: ids.staffId, name: "Sam", role: "Hair", rating: null },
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

describe("the customer's manage link", () => {
  /** Books, then reads the secret link out of the customer's email. */
  async function bookWithLink() {
    const tools = setup();
    expect((await tools.book({ locale: "en" })).status).toBe(201);
    await vi.waitFor(() => expect(tools.mailer).toHaveBeenCalled());
    const mail = tools.mailer.mock.calls[0]?.[0];
    const token = /\/booking\/([\w-]+)/.exec(mail?.text ?? "")?.[1] ?? "";
    expect(token).not.toBe("");
    const base = `/api/v1/bookings/manage/${token}`;
    tools.mailer.mockClear();
    return { ...tools, base };
  }

  it("should show the booking and refuse a wrong link", async () => {
    const { app, base } = await bookWithLink();

    const res = await request(app).get(`${base}?lang=en`);
    expect(res.body.data).toMatchObject({
      serviceName: "Cut",
      staffName: "Sam",
      start: at(10),
      canChange: true,
      canReview: false,
    });
    const wrong = await request(app).get(
      "/api/v1/bookings/manage/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
    );
    expect(wrong.status).toBe(404);
  });

  it("should move the booking, even onto part of its own time", async () => {
    const { app, base, slots, mailer } = await bookWithLink();

    const free = await request(app).get(`${base}/availability?date=${date}`);
    expect(free.body.data.map((s: { start: string }) => s.start)).toContain(
      at(10, 30),
    );
    const res = await request(app)
      .post(`${base}/move`)
      .send({ start: at(10, 30) });

    expect(res.status).toBe(204);
    const saved = await BookingModel.findOne().lean();
    expect(saved?.start.toISOString()).toBe(at(10, 30));
    expect(await SlotLockModel.countDocuments()).toBe(9);
    expect(await slots()).toContain(at(9, 30));
    await vi.waitFor(() => expect(mailer).toHaveBeenCalledTimes(2));
    expect(mailer.mock.calls[0]?.[0].subject).toContain("was moved");
  });

  it("should cancel once and free the time", async () => {
    const { app, base, slots, mailer } = await bookWithLink();

    expect((await request(app).post(`${base}/cancel`)).status).toBe(204);
    expect((await request(app).post(`${base}/cancel`)).status).toBe(409);
    const saved = await BookingModel.findOne().lean();
    expect(saved?.status).toBe("cancelled");
    expect(await SlotLockModel.countDocuments()).toBe(0);
    expect(await slots()).toContain(at(10));
    await vi.waitFor(() => expect(mailer).toHaveBeenCalledTimes(2));
    expect(mailer.mock.calls[1]?.[0].subject).toBe(
      "Booking cancelled: Test Customer",
    );
  });

  it("should refuse changes shortly before the appointment", async () => {
    const { app, base } = await bookWithLink();
    const soon = Date.now() + 60 * 60 * 1000;
    await BookingModel.updateOne(
      {},
      { start: new Date(soon), end: new Date(soon + 45 * 60_000) },
    );

    const res = await request(app).post(`${base}/cancel`);

    expect(res.status).toBe(409);
    expect(res.body.message).toBe("too_late_to_change");
  });

  it("should take one review after the visit, hidden until published", async () => {
    const { app, base } = await bookWithLink();
    const review = { rating: 5, comment: "Lovely cut, thank you!" };

    const early = await request(app).post(`${base}/review`).send(review);
    expect(early.status).toBe(409);
    await BookingModel.updateOne({}, { status: "completed" });
    expect(
      (await request(app).post(`${base}/review`).send(review)).status,
    ).toBe(201);
    expect(
      (await request(app).post(`${base}/review`).send(review)).status,
    ).toBe(409);

    const saved = await TestimonialModel.findOne().lean();
    expect(saved).toMatchObject({
      author: "Test C.",
      rating: 5,
      isPublished: false,
      serviceName: "Cut",
    });
    const view = await request(app).get(base);
    expect(view.body.data.review).toEqual({
      rating: 5,
      comment: "Lovely cut, thank you!",
    });
  });

  it("should give a stylist the average stars of her published reviews", async () => {
    const { app, base } = await bookWithLink();
    await BookingModel.updateOne({}, { status: "completed" });
    await request(app)
      .post(`${base}/review`)
      .send({ rating: 4, comment: "Nice cut" });
    const staffUrl = `/api/v1/services/${ids.serviceId}/staff`;

    // Hidden reviews do not count.
    expect((await request(app).get(staffUrl)).body.data[0].rating).toBeNull();
    // An older review knows its stylist only through its booking.
    await TestimonialModel.updateOne(
      {},
      { isPublished: true, $unset: { staff: 1 } },
    );
    await TestimonialModel.create({
      author: "Rana K.",
      quote: { en: "Great" },
      rating: 5,
      staff: ids.staffId,
      isPublished: true,
    });

    const staff = await request(app).get(staffUrl);
    expect(staff.body.data[0].rating).toEqual({ average: 4.5, count: 2 });
    const team = await request(app).get("/api/v1/team");
    const sam = team.body.data.find((m: { name: string }) => m.name === "Sam");
    expect(sam.rating).toEqual({ average: 4.5, count: 2 });
    const reviews = await request(app).get("/api/v1/testimonials");
    expect(reviews.body.data[0]).toMatchObject({
      staffName: "Sam",
      serviceName: "Cut",
    });
    expect(reviews.body.data[0].booking).toBeUndefined();
  });
});

describe("any available stylist", () => {
  it("should offer times when anyone is free and give them to a free stylist", async () => {
    await StaffMemberModel.updateOne(
      { "name.en": "Lea" },
      { $push: { services: ids.serviceId } },
    );
    const { app, book } = setup();
    expect((await book()).status).toBe(201); // Sam at 10:00

    const free = await request(app)
      .get("/api/v1/availability")
      .query({ serviceId: ids.serviceId, staffId: "any", date });
    expect(free.body.data.map((s: { start: string }) => s.start)).toContain(
      at(10),
    );

    const second = await book({ staffId: "any", email: "two@example.com" });
    expect(second.status).toBe(201);
    expect(second.body.data.staffName).toBe("Lea");
    const third = await book({ staffId: "any", email: "three@example.com" });
    expect(third.status).toBe(409);
  });
});

describe("offers", () => {
  it("should show and charge the offer price, and ignore a higher one", async () => {
    await ServiceModel.updateOne({ _id: ids.serviceId }, { salePrice: 12 });
    const { app, book } = setup();

    const catalog = await request(app).get("/api/v1/catalog?lang=en");
    expect(catalog.body.data.services[0]).toMatchObject({
      price: 12,
      originalPrice: 15,
    });
    const res = await book();
    expect(res.body.data.price).toBe(12);
    const saved = await BookingModel.findOne().lean();
    expect(saved?.snapshot.price).toBe(12);

    await ServiceModel.updateOne({ _id: ids.serviceId }, { salePrice: 20 });
    const later = await request(app).get("/api/v1/catalog?lang=en");
    expect(later.body.data.services[0]).toMatchObject({
      price: 15,
      originalPrice: null,
    });
  });
});

describe("several services in one booking", () => {
  it("should book them back to back with one stylist who does both", async () => {
    const nails = await ServiceModel.findOne({ "name.en": "Nails" }).orFail();
    const both = [ids.serviceId, String(nails._id)];
    await StaffMemberModel.updateOne(
      { _id: ids.staffId },
      { $push: { services: nails._id } },
    );
    const { app, book } = setup();

    const team = await request(app)
      .get("/api/v1/staff-for")
      .query({ serviceIds: both.join(",") });
    expect(team.body.data).toEqual([
      { id: ids.staffId, name: "Sam", role: "Hair", rating: null },
    ]);
    const free = await request(app)
      .get("/api/v1/availability")
      .query({ serviceIds: both.join(","), staffId: ids.staffId, date });
    expect(free.status).toBe(200);

    const res = await book({
      serviceId: undefined,
      serviceIds: both,
      locale: "en",
    });

    expect(res.status).toBe(201);
    expect(res.body.data).toMatchObject({
      serviceName: "Cut + Nails",
      durationMinutes: 75,
      price: 25,
    });
    const saved = await BookingModel.findOne().lean();
    expect(saved?.end.toISOString()).toBe(at(11, 15));
    expect(saved?.items?.map((item) => item.name)).toEqual(["Cut", "Nails"]);
    // Lea does not do haircuts, so she cannot take both.
    const lea = await StaffMemberModel.findOne({ "name.en": "Lea" }).orFail();
    const refused = await book({
      serviceId: undefined,
      serviceIds: both,
      staffId: String(lea._id),
      start: at(14),
      email: "other@example.com",
    });
    expect(refused.status).toBe(422);
  });
});

describe("reminders", () => {
  it("should remind once, the day before, only bookings made earlier", async () => {
    const { book } = setup();
    await book();
    await book({ start: at(12), email: "late@example.com" });
    const [early, late] = await BookingModel.find().sort({ start: 1 });
    const start = early?.start.getTime() ?? 0;
    // The first was booked two days ahead; the second only the night before.
    await BookingModel.collection.updateOne(
      { _id: early?._id },
      { $set: { createdAt: new Date(start - 48 * 3600_000) } },
    );
    await BookingModel.collection.updateOne(
      { _id: late?._id },
      { $set: { createdAt: new Date(start - 12 * 3600_000) } },
    );
    const mailer = vi.fn(async (_mail: Mail) => {});
    const service = createBookingService(env, mailer);
    const dayBefore = new Date(start - 20 * 3600_000);

    expect(await service.sendDueReminders(dayBefore)).toBe(1);
    expect(await service.sendDueReminders(dayBefore)).toBe(0);

    expect(mailer).toHaveBeenCalledTimes(1);
    const mail = mailer.mock.calls[0]?.[0];
    expect(mail?.to).toBe("customer@example.com");
    expect(mail?.subject).toContain("تذكير بموعدك");
  });
});

describe("group bookings", () => {
  async function nailsId() {
    const nails = await ServiceModel.findOne({ legacyId: 2 }).orFail();
    return String(nails._id);
  }

  it("should offer only times when everyone can start together", async () => {
    const { app } = setup();
    const nails = await nailsId();
    const slots = (guests: string) =>
      request(app).get("/api/v1/group-availability").query({ date, guests });

    const fits = await slots(`${ids.serviceId}:any|${nails}:any`);
    // Only Sam does cuts, so two cuts at once never fit.
    const twoCuts = await slots(`${ids.serviceId}:any|${ids.serviceId}:any`);

    expect(fits.status).toBe(200);
    expect(fits.body.data.map((s: { start: string }) => s.start)).toContain(
      at(10),
    );
    expect(twoCuts.body.data).toEqual([]);
  });

  it("should book everyone at once, email the customer once, and refuse a full time", async () => {
    const { app, mailer } = setup();
    const nails = await nailsId();
    const group = {
      name: "Rima Customer",
      phone: "70 000 000",
      email: "rima@example.com",
      locale: "en",
      start: at(10),
      guests: [
        { serviceIds: [ids.serviceId], staffId: "any" },
        { serviceIds: [nails], staffId: "any", name: "Lina" },
      ],
    };

    const res = await request(app).post("/api/v1/bookings/group").send(group);
    const again = await request(app).post("/api/v1/bookings/group").send(group);

    expect(res.status).toBe(201);
    expect(res.body.data.guests).toMatchObject([
      { guestName: "Rima Customer", serviceName: "Cut", staffName: "Sam" },
      { guestName: "Lina", serviceName: "Nails", staffName: "Lea" },
    ]);
    const saved = await BookingModel.find().lean();
    expect(saved).toHaveLength(2);
    expect(String(saved[0]?.group)).toBe(String(saved[1]?.group));
    expect(again.status).toBe(409);
    await vi.waitFor(() =>
      expect(
        mailer.mock.calls.filter(([mail]) => mail.to === "rima@example.com"),
      ).toHaveLength(1),
    );
    const [[customerMail] = []] = mailer.mock.calls.filter(
      ([mail]) => mail.to === "rima@example.com",
    );
    expect(customerMail?.subject).toContain("group booking");
    expect(customerMail?.html).toContain("Lina");
  });
});
