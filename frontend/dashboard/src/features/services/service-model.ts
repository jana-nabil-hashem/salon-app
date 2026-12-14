import { z } from "zod";
import { localized, optionalString, pack, packRequired } from "@/lib/localized";

export const serviceSchema = z.object({
  _id: z.string(),
  name: localized,
  category: localized,
  description: localized,
  durationMinutes: z.number(),
  price: z.number(),
  salePrice: z.number().nullish(),
  featured: z.boolean().default(false),
  image: optionalString,
  isActive: z.boolean().default(true),
});
export type Service = z.output<typeof serviceSchema>;

export const toForm = (service?: Service) => ({
  name: service?.name ?? { en: "", ar: "" },
  category: service?.category ?? { en: "", ar: "" },
  description: service?.description ?? { en: "", ar: "" },
  durationMinutes: String(service?.durationMinutes ?? 30),
  price: String(service?.price ?? ""),
  salePrice: service?.salePrice == null ? "" : String(service.salePrice),
  featured: service?.featured ?? false,
  image: service?.image ?? "",
  isActive: service?.isActive ?? true,
});
export type ServiceForm = ReturnType<typeof toForm>;

/** A readable link name with a random ending, so two names never collide. */
function newSlug(name: string): string {
  const base = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 60);
  return `${base || "service"}-${crypto.randomUUID().slice(0, 6)}`;
}

/** Converts the form to the API body. Throws a readable error. */
export function toBody(form: ServiceForm, isNew: boolean) {
  const duration = Number(form.durationMinutes);
  const price = Number(form.price);
  const name = packRequired(form.name, "Name");
  if (
    !Number.isInteger(duration) ||
    duration < 5 ||
    duration > 600 ||
    duration % 5
  ) {
    throw new Error("Duration must be 5 to 600 minutes, in steps of 5.");
  }
  if (!form.price.trim() || !Number.isFinite(price) || price < 0) {
    throw new Error("Enter a price of 0 or more.");
  }
  const sale = form.salePrice.trim() === "" ? null : Number(form.salePrice);
  if (sale !== null && (!Number.isFinite(sale) || sale < 0 || sale >= price)) {
    throw new Error("The offer price must be lower than the usual price.");
  }
  const category = pack(form.category, "Category");
  const description = pack(form.description, "Description");
  return {
    name,
    durationMinutes: duration,
    price,
    // null ends the offer.
    salePrice: sale,
    featured: form.featured,
    image: form.image,
    isActive: form.isActive,
    // null removes a saved value; a new record simply leaves it out.
    category: category ?? null,
    description: description ?? null,
    ...(isNew && { slug: newSlug(name.en) }),
  };
}
