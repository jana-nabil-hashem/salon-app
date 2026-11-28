import { readCatalog } from "../repositories/catalog.repository";
import type { Catalog } from "../shared/catalog";
import type { Locale } from "../shared/constants";

/** Returns the public catalog in one language. */
export function getPublicCatalog(locale: Locale): Promise<Catalog> {
  return readCatalog(locale);
}
