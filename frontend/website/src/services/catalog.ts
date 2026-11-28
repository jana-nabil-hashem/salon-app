import { type Catalog, fetchCatalog } from "@salon/shared";
import { config } from "@/lib/config";

/** Returns the catalog, refreshed every minute, or null if the API is unavailable. */
export async function getCatalog(): Promise<Catalog | null> {
  try {
    return await fetchCatalog(config.apiUrl, {
      next: { revalidate: 60 },
      signal: AbortSignal.timeout(4000),
    });
  } catch {
    // The page still renders with general content; the backend logs API errors.
    return null;
  }
}
