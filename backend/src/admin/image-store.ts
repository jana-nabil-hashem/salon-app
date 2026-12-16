import type { Readable } from "node:stream";
import mongoose from "mongoose";

// Uploaded images live in the database (GridFS), not on the server's disk:
// hosts like Render wipe the disk on every deploy and restart, and each
// salon then needs nothing more than its own database.

const bucket = () => {
  const { db } = mongoose.connection;
  if (!db) throw new Error("The database is not connected");
  return new mongoose.mongo.GridFSBucket(db, { bucketName: "images" });
};

/** Saves an image under its (unique) file name. */
export function storeImage(
  filename: string,
  buffer: Buffer,
  contentType: string,
): Promise<void> {
  return new Promise((resolve, reject) => {
    bucket()
      .openUploadStream(filename, { metadata: { contentType } })
      .on("finish", () => resolve())
      .on("error", reject)
      .end(buffer);
  });
}

export interface StoredImage {
  readonly contentType: string;
  readonly length: number;
  readonly etag: string;
  readonly open: () => Readable;
}

/** The stored image with this name, or null. */
export async function findStoredImage(
  filename: string,
): Promise<StoredImage | null> {
  const [file] = await bucket().find({ filename }).limit(1).toArray();
  if (!file) return null;
  return {
    contentType: String(file.metadata?.contentType ?? "image/jpeg"),
    length: file.length,
    etag: `"${String(file._id)}"`,
    open: () => bucket().openDownloadStream(file._id),
  };
}

/** Deletes every stored copy of this file name. */
export async function removeStoredImage(filename: string): Promise<void> {
  const files = await bucket().find({ filename }).toArray();
  await Promise.all(files.map((file) => bucket().delete(file._id)));
}

/** How many images are stored. */
export const countStoredImages = (): Promise<number> =>
  bucket()
    .find()
    .toArray()
    .then((files) => files.length);
