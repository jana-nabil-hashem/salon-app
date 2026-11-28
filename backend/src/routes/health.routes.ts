import type { ApiSuccess } from "@salon/shared";
import { Router } from "express";

export const healthRouter = Router();

healthRouter.get("/", (_req, res) => {
  const body: ApiSuccess<{ status: "ok" }> = {
    success: true,
    data: { status: "ok" },
  };
  res.json(body);
});
