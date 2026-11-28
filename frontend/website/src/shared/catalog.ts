import { z } from "zod";

// Must match backend/src/shared/catalog.ts.
export const catalogResponseSchema = z.object({
  success: z.literal(true),
  data: z.object({
    services: z.array(
      z.object({
        id: z.number(),
        name: z.string(),
        durationMinutes: z.number(),
        price: z.number(),
        category: z.string().nullable(),
      }),
    ),
    team: z.array(
      z.object({
        id: z.number(),
        name: z.string(),
        role: z.string().nullable(),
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
): Promise<Catalog> {
  const response = await fetch(new URL("/api/v1/catalog", apiUrl), init);
  if (!response.ok) throw new Error(`API responded ${response.status}`);
  return catalogResponseSchema.parse(await response.json()).data;
}
