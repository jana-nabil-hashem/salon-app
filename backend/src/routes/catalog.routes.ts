import { Router } from "express";
import { getCatalog } from "../controllers/catalog.controller";

/** Public, read-only catalog routes. */
export const catalogRouter = Router();

catalogRouter.get("/", getCatalog);
