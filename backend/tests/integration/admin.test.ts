import { mkdtemp, readdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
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
import { createSuperAdmin } from "../../src/admin/bootstrap";
import { createDemoAccount } from "../../src/admin/demo";
import { countStoredImages } from "../../src/admin/image-store";
import { createApp } from "../../src/app";
import { seedContent } from "../../src/db/seed-content";
import type { Mail } from "../../src/emails/mailer";
import {
  AdminTypeModel,
  RefreshTokenModel,
} from "../../src/models/admin.model";
import { BookingModel } from "../../src/models/booking.model";
import { PageModel } from "../../src/models/content.model";
import { ContactMessageModel } from "../../src/models/form.model";
import { ServiceModel } from "../../src/models/service.model";
import { SlotLockModel } from "../../src/models/slot-lock.model";
import { StaffMemberModel } from "../../src/models/staff-member.model";
import { salonInstant } from "../../src/utils/slots";
import {
  nextWorkingDay,
  resetSalon,
  startTestDatabase,
} from "../factories/database";
import { testEnv } from "../factories/env";

const LOGIN = { email: "owner@example.com", password: "a-long-test-password" };
const PNG = Buffer.from("89504e470d0a1a0a0000000d49484452", "hex");

let stop: () => Promise<void>;
let uploads: string;
let ids: { serviceId: string; staffId: string };

beforeAll(async () => {
  uploads = await mkdtemp(join(tmpdir(), "salon-uploads-"));
  stop = await startTestDatabase();
}, 600_000);
afterAll(async () => {
  await stop?.();
  await rm(uploads, { recursive: true, force: true });
});
beforeEach(async () => {
  ids = await resetSalon();
  await seedContent();
  await createSuperAdmin({ ...LOGIN, firstName: "Test", lastName: "Owner" });
});

const makeApp = () =>
  createApp(
    testEnv({ UPLOAD_DIR: uploads }),
    vi.fn(async (_mail: Mail) => {}),
  );

async function signIn(app = makeApp(), login = LOGIN) {
  const res = await request(app).post("/api/v1/admin/auth/login").send(login);
  const cookie = String(res.headers["set-cookie"]?.[0] ?? "");
  const token: string = res.body.data?.accessToken ?? "";
  const as = (
    method: "get" | "post" | "patch" | "put" | "delete",
    url: string,
  ) =>
    request(app)
      [method](`/api/v1/admin${url}`)
      .set("Authorization", `Bearer ${token}`);
  return { app, res, cookie, as };
}

describe("admin sign-in", () => {
  it("should set a strict http-only cookie and hide the refresh token", async () => {
    const { res, cookie } = await signIn();

    expect(res.status).toBe(200);
    expect(cookie).toMatch(/HttpOnly/);
    expect(cookie).toMatch(/SameSite=Strict/);
    expect(res.body.data).not.toHaveProperty("refreshToken");
    expect(JSON.stringify(res.body)).not.toContain("passwordHash");
    const stored = await RefreshTokenModel.findOne().lean();
    expect(cookie).not.toContain(stored?.tokenHash);
  });

  it("should give the same error for a wrong password and unknown email", async () => {
    const app = makeApp();
    const wrong = await signIn(app, { ...LOGIN, password: "nope" });
    const unknown = await signIn(app, { ...LOGIN, email: "x@example.com" });

    expect(wrong.res.status).toBe(401);
    expect(unknown.res.body).toEqual(wrong.res.body);
  });

  it("should let each refresh token work only once", async () => {
    const { app, cookie } = await signIn();
    const renew = () =>
      request(app).post("/api/v1/admin/auth/refresh").set("Cookie", cookie);

    expect((await renew()).status).toBe(200);
    expect((await renew()).status).toBe(401);
  });

  it.each([
    "/services",
    "/bookings",
    "/settings",
    "/admins",
    "/auth/me",
  ])("should require sign-in for %s", async (url) => {
    const res = await request(makeApp()).get(`/api/v1/admin${url}`);

    expect(res.status).toBe(401);
  });

  it("should limit repeated failed sign-ins", async () => {
    const app = makeApp();
    let last = 0;
    for (let i = 0; i < 11; i++) {
      last = (await signIn(app, { ...LOGIN, password: "nope" })).res.status;
    }

    expect(last).toBe(429);
    // Eleven slow password checks: more than the default 5 s on a busy machine.
  }, 30_000);
});

describe("roles", () => {
  it("should allow only what a role grants", async () => {
    const owner = await signIn();
    const role = await owner.as("post", "/roles").send({
      name: "Reception",
      privileges: [
        {
          resource: "services",
          read: true,
          write: false,
          update: false,
          delete: false,
        },
      ],
    });
    const staffLogin = {
      email: "desk@example.com",
      password: "another-long-password",
    };
    await owner.as("post", "/admins").send({
      ...staffLogin,
      firstName: "Front",
      lastName: "Desk",
      type: role.body.data._id,
    });

    const desk = await signIn(owner.app, staffLogin);

    expect((await desk.as("get", "/services")).status).toBe(200);
    expect((await desk.as("delete", `/services/${ids.serviceId}`)).status).toBe(
      403,
    );
    expect((await desk.as("get", "/bookings")).status).toBe(403);
    expect((await desk.as("get", "/admins")).status).toBe(403);
  });

  describe("stylist accounts", () => {
    const stylistLogin = {
      email: "rima@example.com",
      password: "rima-long-password",
    };
    const start = () =>
      new Date(salonInstant(nextWorkingDay(), 600)).toISOString();

    /** Rima (staff 1) has one booking and Lina (staff 2, Nail artist) another. */
    async function setUp() {
      const owner = await signIn();
      const role = await owner.as("post", "/roles").send({
        name: "Stylist",
        privileges: [
          {
            resource: "bookings",
            read: true,
            write: true,
            update: true,
            delete: false,
          },
        ],
      });
      await owner.as("post", "/admins").send({
        ...stylistLogin,
        firstName: "Rima",
        lastName: "Stylist",
        type: role.body.data._id,
        staff: ids.staffId,
      });
      await request(owner.app)
        .post("/api/v1/bookings")
        .send({
          ...ids,
          start: start(),
          name: "Rima Customer",
          phone: "70000000",
          email: "a@example.com",
        });
      const rimas = await BookingModel.findOne().orFail();
      const lina = await StaffMemberModel.findOneAndUpdate(
        { legacyId: 2 },
        { role: { en: "Nail artist", ar: "فنانة أظافر" } },
        { new: true },
      ).orFail();
      const { _id, ...copy } = rimas.toObject();
      const linas = await BookingModel.create({
        ...copy,
        staff: lina._id,
        customer: { ...copy.customer, name: "Lina Customer" },
      });
      const stylist = await signIn(owner.app, stylistLogin);
      return { owner, stylist, rimas, linas, lina };
    }

    it("should show a stylist only her own bookings", async () => {
      const { owner, stylist, linas } = await setUp();

      const mine = await stylist.as("get", "/bookings");
      const all = await owner.as("get", "/bookings");

      expect(mine.body.meta.total).toBe(1);
      expect(mine.body.data[0].customer.name).toBe("Rima Customer");
      expect(all.body.meta.total).toBe(2);
      expect((await stylist.as("get", `/bookings/${linas._id}`)).status).toBe(
        404,
      );
      const cancel = await stylist
        .as("patch", `/bookings/${linas._id}`)
        .send({ status: "cancelled" });
      expect(cancel.status).toBe(404);
    });

    it("should not let a stylist pick another stylist's bookings", async () => {
      const { stylist, lina } = await setUp();

      const res = await stylist.as("get", `/bookings?staffId=${lina._id}`);
      const walkIn = await stylist.as("post", "/bookings").send({
        serviceId: ids.serviceId,
        staffId: String(lina._id),
        start: start(),
        name: "Walk In",
        phone: "70000001",
        email: "b@example.com",
      });

      expect(res.body.meta.total).toBe(1);
      expect(res.body.data[0].customer.name).toBe("Rima Customer");
      expect(walkIn.status).toBe(403);
    });

    it("should filter the owner's bookings by stylist role", async () => {
      const { owner } = await setUp();

      const res = await owner.as("get", "/bookings?role=nail%20artist");

      expect(res.body.meta.total).toBe(1);
      expect(res.body.data[0].customer.name).toBe("Lina Customer");
    });
  });

  it("should not let the super role be edited", async () => {
    const owner = await signIn();
    const superRole = await AdminTypeModel.findOne({ isSuper: true }).orFail();

    const res = await owner
      .as("patch", `/roles/${superRole._id}`)
      .send({ name: "Weaker" });

    expect(res.status).toBe(409);
  });
});

describe("group bookings in the dashboard", () => {
  it("should show the group size and list the group together", async () => {
    const owner = await signIn();
    const nails = await ServiceModel.findOne({ legacyId: 2 }).orFail();
    const res = await request(owner.app)
      .post("/api/v1/bookings/group")
      .send({
        name: "Rima Customer",
        phone: "70000000",
        email: "rima@example.com",
        start: new Date(salonInstant(nextWorkingDay(), 600)).toISOString(),
        guests: [
          { serviceIds: [ids.serviceId], staffId: "any" },
          { serviceIds: [String(nails._id)], staffId: "any" },
        ],
      });
    expect(res.status).toBe(201);

    const list = await owner.as("get", "/bookings");
    const group = String(list.body.data[0].group);
    const together = await owner.as("get", `/bookings?group=${group}`);

    expect(
      list.body.data.map((b: { groupSize: number }) => b.groupSize),
    ).toEqual([2, 2]);
    expect(together.body.meta.total).toBe(2);
    expect(
      together.body.data.map(
        (b: { customer: { name: string } }) => b.customer.name,
      ),
    ).toContain("Rima Customer · Guest 2");
  });
});

describe("no-shows", () => {
  it("should email the customer once, with a link to book the same service", async () => {
    const mailer = vi.fn(async (_mail: Mail) => {});
    const app = createApp(testEnv({ UPLOAD_DIR: uploads }), mailer);
    const owner = await signIn(app);
    await request(app)
      .post("/api/v1/bookings")
      .send({
        ...ids,
        start: new Date(salonInstant(nextWorkingDay(), 600)).toISOString(),
        name: "Rima Customer",
        phone: "70000000",
        email: "rima@example.com",
      });
    const booking = await BookingModel.findOne().orFail();

    const res = await owner
      .as("patch", `/bookings/${booking._id}`)
      .send({ status: "no_show" });
    const missed = () =>
      mailer.mock.calls
        .map(([mail]) => mail)
        .filter((mail) => mail.subject.includes("missed"));
    await vi.waitFor(() => expect(missed()).toHaveLength(1));

    expect(res.status).toBe(200);
    const [mail] = missed();
    expect(mail?.to).toBe("rima@example.com");
    expect(mail?.subject).toContain("You missed your appointment");
    expect(mail?.html).toContain(`/en/book?service=${ids.serviceId}`);
    expect(
      (await BookingModel.findById(booking._id).lean())?.missedNoticeAt,
    ).toBeInstanceOf(Date);
  });
});

describe("demo account", () => {
  async function demo(app = makeApp()) {
    const res = await request(app).post("/api/v1/admin/auth/demo");
    const token: string = res.body.data?.accessToken ?? "";
    const as = (method: "get" | "patch", url: string) =>
      request(app)
        [method](`/api/v1/admin${url}`)
        .set("Authorization", `Bearer ${token}`);
    return { res, as };
  }

  it("should not exist until it is created", async () => {
    const app = makeApp();
    const available = await request(app).get("/api/v1/admin/auth/demo");

    expect(available.body.data.available).toBe(false);
    expect((await demo(app)).res.status).toBe(404);
  });

  it("should see everything, change nothing and hide customers", async () => {
    await createDemoAccount();
    const app = makeApp();
    await request(app)
      .post("/api/v1/bookings")
      .send({
        ...ids,
        start: new Date(salonInstant(nextWorkingDay(), 600)).toISOString(),
        name: "Rima Customer",
        phone: "+961 70 123 456",
        email: "rima@example.com",
      });

    const visitor = await demo(app);
    const bookings = await visitor.as("get", "/bookings");
    const save = await visitor
      .as("patch", "/settings")
      .send({ slotIntervalMinutes: 15 });

    expect(visitor.res.status).toBe(200);
    expect(visitor.res.body.data.admin.role.isDemo).toBe(true);
    expect(bookings.status).toBe(200);
    expect(bookings.body.data[0].customer).toMatchObject({
      name: "R••• C•••",
      phone: "+961 •• ••• •56",
      email: "r•••@•••.com",
    });
    expect(JSON.stringify(bookings.body)).not.toContain("Rima");
    expect(save.status).toBe(403);
    expect((await visitor.as("get", "/admins")).status).toBe(403);
  });
});

describe("images", () => {
  it("should save a real image under a new name and serve it", async () => {
    const owner = await signIn();

    const res = await owner
      .as("post", "/media")
      .field("altEn", "Salon chair")
      .attach("image", PNG, "../../evil name.png");

    expect(res.status).toBe(201);
    const { filename } = res.body.data;
    expect(filename).toMatch(/^[a-f0-9-]{36}\.png$/);
    const file = await request(owner.app).get(`/uploads/${filename}`);
    expect(file.status).toBe(200);
    expect(file.headers["cross-origin-resource-policy"]).toBe("cross-origin");
    expect(file.headers["content-type"]).toBe("image/png");
    expect(file.body).toEqual(PNG);
    // Kept in the database, not on the server's disk.
    expect(await readdir(uploads)).toHaveLength(0);
  });

  it.each([
    [
      "a script renamed to an image",
      Buffer.from("<script>alert(1)</script>"),
      "a.png",
    ],
    ["an SVG", Buffer.from("<svg onload='x'/>"), "a.svg"],
    [
      "a file over 5 MB",
      Buffer.concat([PNG, Buffer.alloc(5 * 1024 * 1024)]),
      "big.png",
    ],
  ])("should reject %s and store nothing", async (_label, content, name) => {
    const before = await countStoredImages();
    const owner = await signIn();

    const res = await owner.as("post", "/media").attach("image", content, name);

    expect(res.status).toBe(422);
    expect(await countStoredImages()).toBe(before);
  });

  it("should not delete an image that content uses", async () => {
    const owner = await signIn();
    const media = await owner
      .as("post", "/media")
      .attach("image", PNG, "a.png");
    await owner
      .as("patch", `/services/${ids.serviceId}`)
      .send({ image: media.body.data.filename });

    const res = await owner.as("delete", `/media/${media.body.data._id}`);

    expect(res.status).toBe(409);
  });
});

describe("content", () => {
  it("should show CMS edits on the public API in both languages", async () => {
    const owner = await signIn();
    const home = await PageModel.findOne({ slug: "home" }).orFail();

    const edit = await owner.as("patch", `/pages/${home._id}`).send({
      sections: [
        { type: "hero", title: { en: "New title", ar: "عنوان جديد" } },
        { type: "cta", visible: false, title: { en: "Hidden" } },
      ],
    });
    const arabic = await request(owner.app).get("/api/v1/pages/home?lang=ar");

    expect(edit.status).toBe(200);
    expect(arabic.body.data.sections).toHaveLength(1);
    expect(arabic.body.data.sections[0].title).toBe("عنوان جديد");
  });

  it("should remove a search title sent as null", async () => {
    const owner = await signIn();
    const home = await PageModel.findOne({ slug: "home" }).orFail();
    const url = `/pages/${home._id}`;
    await owner.as("patch", url).send({ seoTitle: { en: "Search me" } });

    const res = await owner.as("patch", url).send({ seoTitle: null });
    const page = await request(owner.app).get("/api/v1/pages/home");

    expect(res.status).toBe(200);
    expect(page.body.data).not.toHaveProperty("seoTitle");
  });

  it("should hide drafts from the public", async () => {
    const res = await request(makeApp()).get("/api/v1/pages/privacy");

    expect(res.status).toBe(404);
  });

  it.each([
    ["unknown fields", { isDeleted: true }],
    [
      "a script link",
      { sections: [{ type: "cta", buttonHref: "javascript:alert(1)" }] },
    ],
    [
      "an image that was never uploaded",
      { sections: [{ type: "hero", image: "abc.png" }] },
    ],
  ])("should reject %s", async (_label, body) => {
    const owner = await signIn();
    const home = await PageModel.findOne({ slug: "home" }).orFail();

    const res = await owner.as("patch", `/pages/${home._id}`).send(body);

    expect(res.status).toBe(422);
  });

  it("should keep the home page", async () => {
    const owner = await signIn();
    const home = await PageModel.findOne({ slug: "home" }).orFail();

    expect((await owner.as("delete", `/pages/${home._id}`)).status).toBe(409);
  });

  it("should accept null to leave out or remove optional texts", async () => {
    const owner = await signIn();
    const created = await owner.as("post", "/staff").send({
      name: { en: "Nour" },
      role: { en: "Stylist" },
      bio: null,
      services: [ids.serviceId],
      weeklyHours: [{ day: 1, opens: "09:00", closes: "17:00" }],
    });

    const cleared = await owner
      .as("patch", `/staff/${created.body.data?._id}`)
      .send({ role: null });

    expect(created.status).toBe(201);
    expect(cleared.status).toBe(200);
    expect(cleared.body.data).not.toHaveProperty("role");
    expect(cleared.body.data).not.toHaveProperty("bio");
  });

  it("should create, search and soft delete a service", async () => {
    const owner = await signIn();
    const created = await owner.as("post", "/services").send({
      slug: "brow-shaping",
      name: { en: "Brow shaping" },
      durationMinutes: 20,
      price: 8,
    });

    const found = await owner.as("get", "/services?term=brow");
    await owner.as("delete", `/services/${created.body.data._id}`);
    const gone = await owner.as("get", "/services?term=brow");

    expect(found.body.meta.total).toBe(1);
    expect(gone.body.meta.total).toBe(0);
    const log = await owner.as("get", "/activity");
    expect(log.body.meta.total).toBe(2);
  });
});

describe("editable forms and bookings", () => {
  const fields = [
    {
      key: "hair_length",
      type: "select",
      label: { en: "Hair length", ar: "طول الشعر" },
      required: true,
      visible: true,
      options: [{ value: "long", label: { en: "Long", ar: "طويل" } }],
    },
  ];
  const start = new Date(salonInstant(nextWorkingDay(), 600)).toISOString();
  const booking = () => ({
    ...ids,
    start,
    name: "Test Customer",
    phone: "70000000",
    email: "customer@example.com",
  });

  it("should publish a new field, require it and store the answer", async () => {
    const owner = await signIn();
    await owner.as("put", "/forms/booking").send({ fields });
    const form = await request(owner.app).get("/api/v1/forms/booking?lang=ar");
    const send = (answers: object) =>
      request(owner.app)
        .post("/api/v1/bookings")
        .send({ ...booking(), answers });

    const missing = await send({});
    const invalid = await send({ hair_length: "purple" });
    const saved = await send({ hair_length: "long" });

    expect(form.body.data.fields[0].label).toBe("طول الشعر");
    expect(missing.body.errors).toEqual([
      { field: "answers.hair_length", message: "required" },
    ]);
    expect(invalid.status).toBe(422);
    expect(saved.status).toBe(201);
    const stored = await BookingModel.findOne().lean();
    expect(stored?.answers).toMatchObject([
      { label: "Hair length", value: "Long" },
    ]);
  });

  it("should free the time when a booking is cancelled, only once", async () => {
    const owner = await signIn();
    await request(owner.app).post("/api/v1/bookings").send(booking());
    const saved = await BookingModel.findOne().orFail();
    const cancel = () =>
      owner.as("patch", `/bookings/${saved._id}`).send({ status: "cancelled" });

    expect((await cancel()).status).toBe(200);
    expect(await SlotLockModel.countDocuments()).toBe(0);
    expect((await cancel()).status).toBe(409);
    const again = await request(owner.app)
      .post("/api/v1/bookings")
      .send(booking());
    expect(again.status).toBe(201);
  });

  it("should not delete a service with an upcoming booking", async () => {
    const owner = await signIn();
    await request(owner.app).post("/api/v1/bookings").send(booking());

    const res = await owner.as("delete", `/services/${ids.serviceId}`);

    expect(res.status).toBe(409);
  });

  it("should save a contact message and show it in the inbox", async () => {
    const owner = await signIn();

    const sent = await request(owner.app).post("/api/v1/contact").send({
      name: "Test Visitor",
      phone: "70000000",
      email: "visitor@example.com",
      message: "Do you open on Saturday?",
    });
    const inbox = await owner.as("get", "/messages");

    expect(sent.status).toBe(201);
    expect(inbox.body.data[0]).toMatchObject({ status: "new" });
    expect(await ContactMessageModel.countDocuments()).toBe(1);
  });
});
