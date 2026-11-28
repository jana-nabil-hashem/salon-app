// Seeds the database in MONGODB_URI: salon data, content, photos and first admin.
// Safe to run again: it only adds what is missing.
import { connectDatabase, disconnectDatabase } from "../src/db/connect";
import { readSeedFile, seedSalon } from "../src/db/seed";
import { seedAdmin } from "../src/db/seed-admin";
import { seedContent } from "../src/db/seed-content";
import { seedShowcase } from "../src/db/seed-showcase";
import { GalleryModel, MediaModel } from "../src/models/content.model";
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
  await seedShowcase(process.env.UPLOAD_DIR || "public/uploads");
  console.log(await seedAdmin(new URL("../.env", import.meta.url)));

  const [services, team, images, gallery] = await Promise.all([
    ServiceModel.countDocuments(),
    StaffMemberModel.countDocuments(),
    MediaModel.countDocuments(),
    GalleryModel.countDocuments(),
  ]);
  console.log(
    `Database ready: ${services} services, ${team} team, ${images} images, ${gallery} gallery items.`,
  );
} catch (error) {
  // The message can include the host, never the password.
  console.error("Seed failed:", error instanceof Error ? error.name : error);
  console.error(
    "Check Atlas > Network Access (your IP) and the database user and password.",
  );
  process.exitCode = 1;
} finally {
  await disconnectDatabase();
}
