import type { Env } from "../config/env";
import { readCatalog } from "../repositories/catalog.repository";
import type { Catalog } from "../shared/catalog";
import { AppError } from "../utils/app-error";

export type CatalogSource = () => Promise<Catalog>;

/** Returns a catalog reader that responds 503 until Supabase is configured. */
export function createCatalogSource(env: Env): CatalogSource {
  const { SUPABASE_URL: url, SUPABASE_KEY: key } = env;
  return async () => {
    if (!url || !key) throw new AppError("The database is not configured", 503);
    return readCatalog({ url, key });
  };
}
