import type { Request, RequestHandler, Response } from "express";
import {
  type Action,
  ActivityModel,
  type Resource,
} from "../models/admin.model";
import { AppError } from "../utils/app-error";
import {
  findSessionAdmin,
  readAccessToken,
  type SessionAdmin,
} from "./auth.service";
import { hidePersonalData } from "./demo";

const METHOD_ACTION: Record<string, Action> = {
  GET: "read",
  POST: "write",
  PUT: "update",
  PATCH: "update",
  DELETE: "delete",
};

/** The signed-in admin set by `requireAdmin`. */
export function currentAdmin(res: Response): SessionAdmin {
  const admin: SessionAdmin | undefined = res.locals.admin;
  if (!admin) throw new AppError("Please sign in", 401);
  return admin;
}

/** Requires a valid access token. The account and role are rechecked each time. */
export function requireAdmin(secret: string): RequestHandler {
  return async (req, res, next) => {
    const [scheme, token] = (req.headers.authorization ?? "").split(" ");
    const id =
      scheme === "Bearer" && token ? readAccessToken(token, secret) : null;
    const admin = id ? await findSessionAdmin(id) : null;
    if (!admin) throw new AppError("Please sign in", 401);
    res.locals.admin = admin;
    if (admin.role.isDemo) {
      if (!["GET", "HEAD", "OPTIONS"].includes(req.method)) {
        throw new AppError("This is a demo: changes are not saved.", 403);
      }
      const json = res.json.bind(res);
      res.json = (body) => json(hidePersonalData(body));
    }
    next();
  };
}

/** Allows the request only if the role grants the method's action. */
export function requirePermission(resource: Resource): RequestHandler {
  return (req, res, next) => {
    const { role } = currentAdmin(res);
    const action = METHOD_ACTION[req.method];
    const allowed =
      role.isSuper ||
      role.privileges.some(
        (p) => p.resource === resource && action && p[action],
      );
    if (!allowed) throw new AppError("You do not have permission", 403);
    next();
  };
}

export const requireSuperAdmin: RequestHandler = (_req, res, next) => {
  if (!currentAdmin(res).role.isSuper) {
    throw new AppError("You do not have permission", 403);
  }
  next();
};

/** Records who changed what. Details of the change are not stored. */
export async function logActivity(
  req: Request,
  res: Response,
  resource: string,
  targetId?: string,
): Promise<void> {
  await ActivityModel.create({
    admin: currentAdmin(res).id,
    action: req.method.toLowerCase(),
    resource,
    ...(targetId && { targetId }),
  });
}
