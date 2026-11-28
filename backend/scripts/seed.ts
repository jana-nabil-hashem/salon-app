// Imports services, team and hours into the database in MONGODB_URI.
import { connectDatabase, disconnectDatabase } from "../src/db/connect";
import { readSeedFile, seedSalon } from "../src/db/seed";
import { seedContent } from "../src/db/seed-content";
import { ServiceModel } from "../src/models/service.model";
import { StaffMemberModel } from "../src/models/staff-member.model";

const uri = process.env.MONGODB_URI;
if (!uri) throw new Error("Set MONGODB_URI in backend/.env");

try {
  await connectDatabase(uri);
  await seedSalon(
    await readSeedFile(new URL("../seed/salon.json", import.meta.url)),
  );
  await seedContent();
  const [services, team] = await Promise.all([
    ServiceModel.countDocuments(),
    StaffMemberModel.countDocuments(),
  ]);
  console.log(`Database ready: ${services} services, ${team} team members.`);
} catch (error) {
  // The message can include the host, never the password.
  console.error("Import failed:", error instanceof Error ? error.name : error);
  console.error(
    "Check Atlas > Network Access (your IP) and the database user and password.",
  );
  process.exitCode = 1;
} finally {
  await disconnectDatabase();
}
