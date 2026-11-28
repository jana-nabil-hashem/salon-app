import { z } from "zod";
import type { Catalog } from "../shared/catalog";
import { AppError } from "../utils/app-error";
import { logger } from "../utils/logger";
import { type SupabaseConfig, selectRows } from "./supabase-client";

const serviceRows = z.array(
  z.object({
    id: z.number(),
    name: z.string(),
    duration_minutes: z.number(),
    price: z.coerce.number(),
    category: z.string().nullable(),
  }),
);

const staffRows = z.array(
  z.object({ id: z.number(), name: z.string(), role: z.string().nullable() }),
);

/** Reads public services and active staff; throws a 502 AppError if the database fails. */
export async function readCatalog(config: SupabaseConfig): Promise<Catalog> {
  try {
    const [services, team] = await Promise.all([
      selectRows(
        config,
        "services?select=id,name,duration_minutes,price,category&order=id",
        serviceRows,
      ),
      selectRows(
        config,
        "staff?select=id,name,role&active=eq.true&order=id",
        staffRows,
      ),
    ]);
    return {
      services: services.map(({ duration_minutes, ...service }) => ({
        ...service,
        durationMinutes: duration_minutes,
      })),
      team,
    };
  } catch (error) {
    logger.error({ err: error }, "Could not read the catalog");
    throw new AppError("The catalog is unavailable right now", 502);
  }
}
