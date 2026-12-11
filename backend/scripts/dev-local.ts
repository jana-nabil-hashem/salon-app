// Runs the API on a MongoDB stored on this computer, for work without Atlas.
// Emails are off here, so test bookings don't email real people.
// Set LOCAL_EMAILS=on in .env to send them anyway (to test emails).
import { mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { MongoMemoryReplSet } from "mongodb-memory-server";
import { connectDatabase } from "../src/db/connect";
import { readSeedFile, seedSalon } from "../src/db/seed";
import { seedAdmin } from "../src/db/seed-admin";
import { seedContent } from "../src/db/seed-content";
import { seedShowcase } from "../src/db/seed-showcase";

const dbPath = fileURLToPath(new URL("../.local-db", import.meta.url));
mkdirSync(dbPath, { recursive: true });

const server = await MongoMemoryReplSet.create({
  replSet: { count: 1, storageEngine: "wiredTiger" },
  // A fixed port: the replica set remembers it, so a new port on restart fails.
  instanceOpts: [{ dbPath, port: 27027 }],
});
process.env.MONGODB_URI = server.getUri("salon_jana");
const emailsOn = process.env.LOCAL_EMAILS === "on";
if (!emailsOn) {
  process.env.GMAIL_APP_PASSWORD = "";
  process.env.BREVO_API_KEY = "";
}

await connectDatabase(process.env.MONGODB_URI);
await seedSalon(
  await readSeedFile(new URL("../seed/salon.json", import.meta.url)),
);
await seedContent();
await seedShowcase(process.env.UPLOAD_DIR || "public/uploads");
console.log(await seedAdmin(new URL("../.env", import.meta.url)));

const stop = async () => {
  await server.stop({ doCleanup: false });
  process.exit(0);
};
process.once("SIGINT", stop);
process.once("SIGTERM", stop);

console.log(
  `LOCAL database (not Atlas). Emails are ${emailsOn ? "ON" : "off"}.`,
);
await import("../src/server");
