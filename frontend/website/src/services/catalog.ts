import { config } from "@/lib/config";
import { type Catalog, fetchCatalog, type Locale } from "@/shared";
import { CACHE_KEY } from "./content";

/** Returns the catalog, refreshed every minute, or null if the API is unavailable. */
export async function getCatalog(locale: Locale): Promise<Catalog | null> {
  try {
    return await fetchCatalog(
      config.apiUrl,
      {
        headers: CACHE_KEY,
        next: { revalidate: 60 },
        signal: AbortSignal.timeout(4000),
      },
      locale,
    );
  } catch {
    // The page still renders with general content; the backend logs API errors.
    return null;
  }
}
