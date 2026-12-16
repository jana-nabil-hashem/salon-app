import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { findStoredImage, storeImage } from "../admin/image-store";
import { saveImage } from "../admin/media.service";
import { ActivityModel } from "../models/admin.model";
import {
  FaqModel,
  GalleryModel,
  MediaModel,
  PageModel,
} from "../models/content.model";
import { ServiceModel } from "../models/service.model";
import {
  ABOUT_SECTIONS,
  FAQS,
  GALLERY,
  HOME_SECTIONS,
  IMAGE_ALT,
  SERVICE_CONTENT,
  type SeedImage,
} from "./showcase-data";

const sourceOf = (name: string) =>
  fileURLToPath(new URL(`../../seed/images/${name}.jpg`, import.meta.url));

/** Uploads each starter image once and returns its stored file name. */
async function importImages() {
  const files = new Map<SeedImage, string>();
  for (const name of Object.keys(IMAGE_ALT) as SeedImage[]) {
    const originalName = `seed-${name}.jpg`;
    const known = await MediaModel.findOne({ originalName }).lean();
    if (known) {
      // Older databases kept the file on disk only: store it now.
      if (!(await findStoredImage(known.filename))) {
        await storeImage(
          known.filename,
          await readFile(sourceOf(name)),
          "image/jpeg",
        );
      }
      files.set(name, known.filename);
    } else {
      const buffer = await readFile(sourceOf(name));
      const media = await saveImage(
        { buffer, originalname: originalName },
        IMAGE_ALT[name],
      );
      files.set(name, media.filename);
    }
  }
  return (name: SeedImage): string => files.get(name) ?? "";
}

/**
 * Adds photos and showcase content. It only fills what is empty, and leaves
 * pages alone once someone has edited pages in the CMS.
 */
export async function seedShowcase(): Promise<void> {
  const file = await importImages();

  for (const [legacyId, content] of Object.entries(SERVICE_CONTENT)) {
    const service = { legacyId: Number(legacyId) };
    await ServiceModel.updateOne(
      { ...service, image: null },
      { image: file(content.image) },
    );
    await ServiceModel.updateOne(
      { ...service, description: null },
      { description: content.description },
    );
  }

  if (!(await GalleryModel.exists({}))) {
    await GalleryModel.insertMany(
      GALLERY.map((item, order) => ({
        ...item,
        image: file(item.image),
        isPublished: true,
        order,
      })),
    );
  }
  if (!(await FaqModel.exists({}))) {
    await FaqModel.insertMany(
      FAQS.map((faq, order) => ({ ...faq, isPublished: true, order })),
    );
  }

  if (await ActivityModel.exists({ resource: "pages" })) return;
  const pages = { home: HOME_SECTIONS, about: ABOUT_SECTIONS };
  for (const [slug, sections] of Object.entries(pages)) {
    await PageModel.updateOne(
      // Skip pages that already have a picture.
      { slug, sections: { $not: { $elemMatch: { image: { $gt: "" } } } } },
      {
        sections: sections.map((section) =>
          "image" in section
            ? { ...section, image: file(section.image as SeedImage) }
            : section,
        ),
      },
    );
  }
}
