import { z } from "zod";

// Must match backend/src/shared/catalog.ts.
export const catalogResponseSchema = z.object({
  success: z.literal(true),
  data: z.object({
    services: z.array(
      z.object({
        id: z.string(),
        name: z.string(),
        durationMinutes: z.number(),
        price: z.number(),
        originalPrice: z.number().nullable().default(null),
        category: z.string().nullable(),
        description: z.string().nullable().default(null),
      }),
    ),
    team: z.array(
      z.object({
        id: z.string(),
        name: z.string(),
        role: z.string().nullable(),
        rating: z
          .object({ average: z.number(), count: z.number() })
          .nullable()
          .default(null),
      }),
    ),
  }),
});

export type Catalog = z.infer<typeof catalogResponseSchema>["data"];
export type Service = Catalog["services"][number];
export type StaffMember = Catalog["team"][number];

/** Reads the catalog from the backend; throws if it is unreachable or invalid. */
export async function fetchCatalog(
  apiUrl: string,
  init?: RequestInit,
  lang = "en",
): Promise<Catalog> {
  const url = new URL(`/api/v1/catalog?lang=${lang}`, apiUrl);
  const response = await fetch(url, init);
  if (!response.ok) throw new Error(`API responded ${response.status}`);
  return catalogResponseSchema.parse(await response.json()).data;
}
