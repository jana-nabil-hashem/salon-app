import { createHash, randomBytes } from "node:crypto";

/** Only the hash is stored, so a database leak cannot open anyone's booking. */
export const hashManageToken = (token: string): string =>
  createHash("sha256").update(token).digest("hex");

/** A new secret for a customer's "manage my booking" link. */
export function newManageToken(): { token: string; hash: string } {
  const token = randomBytes(24).toString("base64url");
  return { token, hash: hashManageToken(token) };
}
