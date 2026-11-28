import { readFile } from "node:fs/promises";
import { z } from "zod";
import type { DayHours } from "../models/common";
import { ServiceModel } from "../models/service.model";
import { SettingsModel } from "../models/settings.model";
import { StaffMemberModel } from "../models/staff-member.model";

const seedSchema = z.object({
  services: z.array(
    z.object({
      id: z.number(),
      name: z.string(),
      durationMinutes: z.number(),
      price: z.number(),
      category: z.string().nullable(),
    }),
  ),
  team: z.array(
    z.object({ id: z.number(), name: z.string(), role: z.string().nullable() }),
  ),
  serviceStaff: z.record(z.string(), z.array(z.number())),
});

export type SeedData = z.infer<typeof seedSchema>;

/** Monday to Friday, 09:00-17:00: the hours of the previous system. */
export const DEFAULT_HOURS: DayHours[] = [1, 2, 3, 4, 5].map((day) => ({
  day,
  opens: "09:00",
  closes: "17:00",
}));

const slugify = (text: string): string =>
  text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

/** Reads and validates the salon data exported from the previous system. */
export async function readSeedFile(path: string | URL): Promise<SeedData> {
  return seedSchema.parse(JSON.parse(await readFile(path, "utf8")));
}

/**
 * Adds missing records only: running it again never overwrites later edits.
 */
export async function seedSalon(data: SeedData): Promise<void> {
  const insertOnly = { upsert: true, setDefaultsOnInsert: true } as const;

  await SettingsModel.updateOne(
    { key: "salon" },
    { $setOnInsert: { openingHours: DEFAULT_HOURS, holidays: [] } },
    insertOnly,
  );

  for (const [order, service] of data.services.entries()) {
    await ServiceModel.updateOne(
      { legacyId: service.id },
      {
        $setOnInsert: {
          slug: `${slugify(service.name) || "service"}-${service.id}`,
          name: { en: service.name },
          ...(service.category && { category: { en: service.category } }),
          durationMinutes: service.durationMinutes,
          price: service.price,
          order,
        },
      },
      insertOnly,
    );
  }

  const services = await ServiceModel.find({ legacyId: { $ne: null } })
    .select("legacyId")
    .lean();

  for (const [order, member] of data.team.entries()) {
    const offered = services.filter((service) =>
      data.serviceStaff[String(service.legacyId)]?.includes(member.id),
    );
    await StaffMemberModel.updateOne(
      { legacyId: member.id },
      {
        $setOnInsert: {
          name: { en: member.name },
          ...(member.role && { role: { en: member.role } }),
          services: offered.map((service) => service._id),
          weeklyHours: DEFAULT_HOURS,
          timeOff: [],
          order,
        },
      },
      insertOnly,
    );
  }
}
