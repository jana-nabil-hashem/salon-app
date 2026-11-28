import type { RequestHandler } from "express";
import type { CatalogSource } from "../services/catalog.service";
import type { ApiSuccess } from "../shared/api";
import type { Catalog } from "../shared/catalog";

/** Responds with services and team. Express 5 forwards rejections to the error handler. */
export function getCatalog(source: CatalogSource): RequestHandler {
  return async (_req, res) => {
    const body: ApiSuccess<Catalog> = { success: true, data: await source() };
    res.json(body);
  };
}
