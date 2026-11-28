import type { RequestHandler } from "express";
import { getPublicCatalog } from "../services/catalog.service";
import type { ApiSuccess } from "../shared/api";
import type { Catalog } from "../shared/catalog";
import { languageSchema, validate } from "../validators/booking.validator";

/** Responds with services and team. Express 5 forwards rejections to the error handler. */
export const getCatalog: RequestHandler = async (req, res) => {
  const { lang } = validate(languageSchema, req.query);
  const body: ApiSuccess<Catalog> = {
    success: true,
    data: await getPublicCatalog(lang),
  };
  res.json(body);
};
