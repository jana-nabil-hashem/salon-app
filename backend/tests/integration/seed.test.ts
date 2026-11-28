import { mkdtemp, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import request from "supertest";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { createApp } from "../../src/app";
import { seedAdmin } from "../../src/db/seed-admin";
import { seedContent } from "../../src/db/seed-content";
import { seedShowcase } from "../../src/db/seed-showcase";
import { ActivityModel, AdminModel } from "../../src/models/admin.model";
import {
  GalleryModel,
  MediaModel,
  PageModel,
} from "../../src/models/content.model";
import { ServiceModel } from "../../src/models/service.model";
import { resetSalon, startTestDatabase } from "../factories/database";
import { testEnv } from "../factories/env";

let stop: () => Promise<void>;
let folder: string;

beforeAll(async () => {
  folder = await mkdtemp(join(tmpdir(), "salon-seed-"));
  stop = await startTestDatabase();
  await resetSalon();
  await seedContent();
}, 600_000);
afterAll(async () => {
  vi.unstubAllEnvs();
  await stop?.();
  await rm(folder, { recursive: true, force: true });
});

const homeSections = async () =>
  (await PageModel.findOne({ slug: "home" }).orFail().lean()).sections;

describe("seedShowcase", () => {
  it("should add photos and content once, even when run twice", async () => {
    const uploads = join(folder, "uploads");

    await seedShowcase(uploads);
    await seedShowcase(uploads);

    expect(await MediaModel.countDocuments()).toBe(12);
    expect(await GalleryModel.countDocuments()).toBe(8);
    expect(await readdir(uploads)).toHaveLength(12);
    expect((await homeSections())[0]?.image).toMatch(/\.jpg$/);
    const service = await ServiceModel.findOne({ legacyId: 1 }).lean();
    expect(service?.description?.ar).toBeTruthy();
  });

  it("should not overwrite pages edited in the CMS", async () => {
    await PageModel.updateOne(
      { slug: "home" },
      { sections: [{ type: "text" }] },
    );
    await ActivityModel.create({
      admin: "a".repeat(24),
      action: "patch",
      resource: "pages",
    });

    await seedShowcase(join(folder, "uploads"));

    expect(await homeSections()).toHaveLength(1);
  });
});

describe("seedAdmin", () => {
  it("should save a generated password that works, and keep it on rerun", async () => {
    const envFile = join(folder, "test.env");
    await writeFile(envFile, "OWNER_EMAIL=owner@example.com\n");
    vi.stubEnv("OWNER_EMAIL", "owner@example.com");
    vi.stubEnv("ADMIN_EMAIL", "");
    vi.stubEnv("ADMIN_PASSWORD", "");

    const message = await seedAdmin(pathToFileURL(envFile));
    const saved = await readFile(envFile, "utf8");
    const password = /^ADMIN_PASSWORD=(.+)$/m.exec(saved)?.[1] ?? "";
    const res = await request(createApp(testEnv(), null))
      .post("/api/v1/admin/auth/login")
      .send({ email: "owner@example.com", password });
    await seedAdmin(pathToFileURL(envFile));

    expect(password.length).toBeGreaterThanOrEqual(20);
    expect(message).not.toContain(password);
    expect(res.status).toBe(200);
    expect(await readFile(envFile, "utf8")).toBe(saved);
    expect(await AdminModel.countDocuments()).toBe(1);
  });
});
