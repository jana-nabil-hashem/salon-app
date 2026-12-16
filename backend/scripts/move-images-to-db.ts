// One-time move: copies images uploaded before they were kept in the
// database from the upload folder into it. Safe to run again.
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { findStoredImage, storeImage } from "../src/admin/image-store";
import { connectDatabase, disconnectDatabase } from "../src/db/connect";
import { MediaModel } from "../src/models/content.model";

const uri = process.env.MONGODB_URI;
if (!uri) throw new Error("Set MONGODB_URI in backend/.env");
const folder = process.env.UPLOAD_DIR || "public/uploads";

try {
  await connectDatabase(uri);
  let moved = 0;
  let stored = 0;
  const missing: string[] = [];
  for (const media of await MediaModel.find().lean()) {
    if (await findStoredImage(media.filename)) {
      stored += 1;
      continue;
    }
    const buffer = await readFile(join(folder, media.filename)).catch(
      () => null,
    );
    if (!buffer) {
      missing.push(media.originalName ?? media.filename);
      continue;
    }
    await storeImage(media.filename, buffer, media.mimeType ?? "image/jpeg");
    moved += 1;
  }
  console.log(
    `Moved ${moved} images, ${stored} were already in the database, ${missing.length} not found on this computer.`,
  );
  if (missing.length) console.log(`Upload these again: ${missing.join(", ")}`);
} finally {
  await disconnectDatabase();
}
