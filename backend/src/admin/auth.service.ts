import { createHash, randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import {
  AdminModel,
  type AdminTypeDocument,
  AdminTypeModel,
  RefreshTokenModel,
} from "../models/admin.model";
import { AppError } from "../utils/app-error";
import { findDemoAccount } from "./demo";

export const ACCESS_SECONDS = 15 * 60;
export const REFRESH_SECONDS = 7 * 24 * 60 * 60;
const BCRYPT_COST = 12;
// Compared when the email is unknown, so both cases take similar time.
const DUMMY_HASH = bcrypt.hashSync(
  randomBytes(16).toString("hex"),
  BCRYPT_COST,
);

export const hashPassword = (plain: string): Promise<string> =>
  bcrypt.hash(plain, BCRYPT_COST);

const hashToken = (token: string): string =>
  createHash("sha256").update(token).digest("hex");

export interface SessionAdmin {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: Pick<AdminTypeDocument, "name" | "isSuper" | "privileges"> & {
    isDemo: boolean;
  };
  /** Set for a stylist's account (never for a super admin): their bookings only. */
  staffId: string | null;
}

/** Returns an active admin with an active role, or null. */
export async function findSessionAdmin(
  id: string,
): Promise<SessionAdmin | null> {
  const admin = await AdminModel.findOne({
    _id: id,
    isActive: true,
    isDeleted: false,
  }).lean();
  if (!admin) return null;
  const role = await AdminTypeModel.findOne({
    _id: admin.type,
    isActive: true,
    isDeleted: false,
  }).lean();
  if (!role) return null;

  const { email, firstName, lastName } = admin;
  const { name, isSuper, privileges, isDemo = false } = role;
  return {
    id: String(admin._id),
    email,
    firstName,
    lastName,
    role: { name, isSuper, privileges, isDemo },
    staffId: admin.staff && !isSuper ? String(admin.staff) : null,
  };
}

async function createSession(admin: SessionAdmin, secret: string) {
  const refreshToken = randomBytes(48).toString("hex");
  await RefreshTokenModel.create({
    tokenHash: hashToken(refreshToken),
    admin: admin.id,
    expiresAt: new Date(Date.now() + REFRESH_SECONDS * 1000),
  });
  const accessToken = jwt.sign({ typ: "access" }, secret, {
    subject: admin.id,
    expiresIn: ACCESS_SECONDS,
    algorithm: "HS256",
  });
  return { admin, accessToken, refreshToken };
}

/** Checks the password and starts a session. The error never says which part failed. */
export async function login(email: string, password: string, secret: string) {
  const record = await AdminModel.findOne({
    email: email.toLowerCase(),
    isDeleted: false,
  })
    .select("+passwordHash")
    .lean();
  const matches = await bcrypt.compare(
    password,
    record?.passwordHash ?? DUMMY_HASH,
  );
  const admin =
    record && matches ? await findSessionAdmin(String(record._id)) : null;
  if (!admin) throw new AppError("Email or password is incorrect", 401);
  return createSession(admin, secret);
}

/** Starts a session for the demo account, when there is one. */
export async function demoLogin(secret: string) {
  const id = await findDemoAccount();
  const admin = id ? await findSessionAdmin(id) : null;
  if (!admin) throw new AppError("There is no demo account", 404);
  return createSession(admin, secret);
}

/** Exchanges a refresh token for a new session; each token works once. */
export async function refresh(token: string | undefined, secret: string) {
  const stored = token
    ? await RefreshTokenModel.findOneAndDelete({
        tokenHash: hashToken(token),
        expiresAt: { $gt: new Date() },
      }).lean()
    : null;
  const admin = stored ? await findSessionAdmin(String(stored.admin)) : null;
  if (!admin) throw new AppError("Please sign in again", 401);
  return createSession(admin, secret);
}

export async function logout(token: string | undefined): Promise<void> {
  if (token) await RefreshTokenModel.deleteOne({ tokenHash: hashToken(token) });
}

/** Returns the admin ID from a valid access token, or null. */
export function readAccessToken(token: string, secret: string): string | null {
  try {
    const payload = jwt.verify(token, secret, { algorithms: ["HS256"] });
    return typeof payload === "object" && payload.typ === "access"
      ? (payload.sub ?? null)
      : null;
  } catch {
    return null;
  }
}
