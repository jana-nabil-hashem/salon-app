import { access, copyFile, mkdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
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
async function importImages(uploadDir: string) {
  const files = new Map<SeedImage, string>();
  for (const name of Object.keys(IMAGE_ALT) as SeedImage[]) {
    const originalName = `seed-${name}.jpg`;
    const known = await MediaModel.findOne({ originalName }).lean();
    if (known) {
      // The database may be shared while the upload folder is new: restore it.
      const target = join(uploadDir, known.filename);
      await access(target).catch(async () => {
        await mkdir(uploadDir, { recursive: true });
        await copyFile(sourceOf(name), target);
      });
      files.set(name, known.filename);
    } else {
      const buffer = await readFile(sourceOf(name));
      const media = await saveImage(
        uploadDir,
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
export async function seedShowcase(uploadDir: string): Promise<void> {
  const file = await importImages(uploadDir);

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
