import { Router } from "express";
import { getCatalog } from "../controllers/catalog.controller";
import type { CatalogSource } from "../services/catalog.service";

/** Public, read-only catalog routes. */
export function catalogRouter(source: CatalogSource): Router {
  const router = Router();
  router.get("/", getCatalog(source));
  return router;
}
