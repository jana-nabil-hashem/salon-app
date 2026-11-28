import { MongoMemoryReplSet } from "mongodb-memory-server";
import mongoose from "mongoose";
import { connectDatabase, disconnectDatabase } from "../../src/db/connect";
import { type SeedData, seedSalon } from "../../src/db/seed";
import { ServiceModel } from "../../src/models/service.model";
import { StaffMemberModel } from "../../src/models/staff-member.model";
import { upcomingSalonDays } from "../../src/shared/format";

const SEED: SeedData = {
  services: [
    { id: 1, name: "Cut", durationMinutes: 45, price: 15, category: "Hair" },
    { id: 2, name: "Nails", durationMinutes: 30, price: 10, category: null },
  ],
  team: [
    { id: 1, name: "Sam", role: "Hair" },
    { id: 2, name: "Lea", role: null },
  ],
  serviceStaff: { "1": [1], "2": [2] },
};

/** Starts a temporary MongoDB replica set (transactions need one). */
export async function startTestDatabase() {
  const server = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
  await connectDatabase(server.getUri("salon_test"));
  return async () => {
    await disconnectDatabase();
    await server.stop();
  };
}

/** Empties the database, loads sample data and returns its IDs. */
export async function resetSalon() {
  const collections = Object.values(mongoose.connection.collections);
  await Promise.all(collections.map((c) => c.deleteMany({})));
  await seedSalon(SEED);

  const [service, staff] = await Promise.all([
    ServiceModel.findOne({ legacyId: 1 }).orFail(),
    StaffMemberModel.findOne({ legacyId: 1 }).orFail(),
  ]);
  return { serviceId: String(service._id), staffId: String(staff._id) };
}

/** A future weekday inside the booking window. */
export function nextWorkingDay(): string {
  const day = upcomingSalonDays(14)
    .slice(2)
    .find((d) => ![0, 6].includes(new Date(`${d}T00:00:00Z`).getUTCDay()));
  if (!day) throw new Error("No working day found");
  return day;
}
