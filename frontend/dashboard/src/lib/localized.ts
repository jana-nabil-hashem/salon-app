import { z } from "zod";

/** An { en, ar } text from the API; missing values become "" for inputs. */
export const localized = z
  .object({ en: z.string().default(""), ar: z.string().default("") })
  .nullish()
  .transform((value) => value ?? { en: "", ar: "" });

export const optionalString = z
  .string()
  .nullish()
  .transform((value) => value ?? "");

export type Localized = z.output<typeof localized>;

/** Empty text is left out; Arabic alone is an error the user must fix. */
export function pack(value: Localized, where: string) {
  const en = value.en.trim();
  const ar = value.ar.trim();
  if (!en && ar) throw new Error(`${where}: add the English text too.`);
  return en ? { en, ...(ar && { ar }) } : undefined;
}

/** Like `pack`, but the English text must be filled in. */
export function packRequired(value: Localized, where: string) {
  const packed = pack(value, where);
  if (!packed) throw new Error(`${where}: the English text is required.`);
  return packed;
}
