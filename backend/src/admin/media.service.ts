import { randomUUID } from "node:crypto";
import { unlink } from "node:fs/promises";
import { join } from "node:path";
import {
  GalleryModel,
  MediaModel,
  PageModel,
  TestimonialModel,
} from "../models/content.model";
import { ServiceModel } from "../models/service.model";
import { SettingsModel } from "../models/settings.model";
import { StaffMemberModel } from "../models/staff-member.model";
import { AppError } from "../utils/app-error";
import { removeStoredImage, storeImage } from "./image-store";

export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;

const TYPES = [
  {
    ext: "jpg",
    mime: "image/jpeg",
    matches: (b: Buffer) =>
      b.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff])),
  },
  {
    ext: "png",
    mime: "image/png",
    matches: (b: Buffer) =>
      b
        .subarray(0, 8)
        .equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])),
  },
  {
    ext: "webp",
    mime: "image/webp",
    matches: (b: Buffer) =>
      b.toString("ascii", 0, 4) === "RIFF" &&
      b.toString("ascii", 8, 12) === "WEBP",
  },
] as const;

interface Upload {
  readonly buffer: Buffer;
  readonly originalname: string;
}

/** Saves an image after checking its real content, not its name. */
export async function saveImage(
  file: Upload,
  alt?: { en: string; ar?: string },
) {
  const type = TYPES.find((candidate) => candidate.matches(file.buffer));
  if (!type)
    throw new AppError("Only JPG, PNG and WebP images are allowed", 422);

  const filename = `${randomUUID()}.${type.ext}`;
  await storeImage(filename, file.buffer, type.mime);
  try {
    return await MediaModel.create({
      filename,
      originalName: file.originalname.slice(0, 200),
      mimeType: type.mime,
      size: file.buffer.length,
      ...(alt && { alt }),
    });
  } catch (error) {
    await removeStoredImage(filename).catch(() => {});
    throw error;
  }
}

async function isImageUsed(filename: string): Promise<boolean> {
  const live = { isDeleted: false };
  const uses = await Promise.all([
    ServiceModel.exists({ ...live, image: filename }),
    StaffMemberModel.exists({ ...live, image: filename }),
    GalleryModel.exists({ ...live, image: filename }),
    TestimonialModel.exists({ ...live, image: filename }),
    PageModel.exists({ ...live, "sections.image": filename }),
    SettingsModel.exists({ logo: filename }),
  ]);
  return uses.some(Boolean);
}

/**
 * Removes an image and its file, unless content still uses it.
 * `directory` holds images uploaded before they moved to the database.
 */
export async function deleteImage(
  directory: string,
  id: string,
): Promise<void> {
  const media = await MediaModel.findById(id);
  if (!media) throw new AppError("Not found", 404);
  if (await isImageUsed(media.filename)) {
    throw new AppError(
      "This image is in use. Remove it from content first.",
      409,
    );
  }
  await media.deleteOne();
  await removeStoredImage(media.filename);
  await unlink(join(directory, media.filename)).catch(() => {});
}

/** Rejects content that points to an image that was never uploaded. */
export async function assertMediaExists(input: object): Promise<void> {
  const names = new Set<string>();
  const collect = (value: unknown): void => {
    if (!value || typeof value !== "object") return;
    for (const [key, child] of Object.entries(value)) {
      if (
        (key === "image" || key === "logo") &&
        typeof child === "string" &&
        child
      ) {
        names.add(child);
      } else collect(child);
    }
  };
  collect(input);
  if (!names.size) return;
  const found = await MediaModel.countDocuments({
    filename: { $in: [...names] },
  });
  if (found !== names.size) throw new AppError("Image not found", 422);
}
