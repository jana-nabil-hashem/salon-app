import cookieParser from "cookie-parser";
import { type Response, Router } from "express";
import { rateLimit } from "express-rate-limit";
import { z } from "zod";
import type { Env } from "../config/env";
import { validate } from "../validators/booking.validator";
import { currentAdmin, requireAdmin } from "./auth.middleware";
import { login, logout, REFRESH_SECONDS, refresh } from "./auth.service";

const COOKIE = "refresh_token";
const loginSchema = z.object({
  email: z.email().max(254),
  password: z.string().min(1).max(128),
});

/** Sign in, renew, sign out and "who am I" for the CMS. */
export function authRouter(env: Env): Router {
  const router = Router();
  // Online, the CMS and the API are on different sites (vercel.app and
  // onrender.com), so the cookie must be allowed cross-site. CORS allows only
  // the exact CMS origin, so other sites still cannot read the response.
  const production = env.NODE_ENV === "production";
  const cookie = {
    httpOnly: true,
    sameSite: production ? "none" : "strict",
    secure: production,
    path: "/api/v1/admin/auth",
  } as const;

  // The refresh token travels only in the cookie, never in the response body.
  const send = (res: Response, session: Awaited<ReturnType<typeof login>>) => {
    const { admin, accessToken, refreshToken } = session;
    res.cookie(COOKIE, refreshToken, {
      ...cookie,
      maxAge: REFRESH_SECONDS * 1000,
    });
    res.setHeader("Cache-Control", "no-store");
    res.json({ success: true, data: { admin, accessToken } });
  };

  const loginLimit = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    skipSuccessfulRequests: true,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: { success: false, message: "too_many_requests" },
  });

  router.use(cookieParser());
  router.post("/login", loginLimit, async (req, res) => {
    const { email, password } = validate(loginSchema, req.body);
    send(res, await login(email, password, env.JWT_SECRET));
  });
  router.post("/refresh", async (req, res) => {
    send(res, await refresh(req.cookies[COOKIE], env.JWT_SECRET));
  });
  router.post("/logout", async (req, res) => {
    await logout(req.cookies[COOKIE]);
    res.clearCookie(COOKIE, cookie);
    res.status(204).end();
  });
  router.get("/me", requireAdmin(env.JWT_SECRET), (_req, res) => {
    res.json({ success: true, data: currentAdmin(res) });
  });
  return router;
}
