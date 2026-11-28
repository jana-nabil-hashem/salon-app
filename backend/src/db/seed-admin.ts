import { randomBytes } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import { z } from "zod";
import { createSuperAdmin } from "../admin/bootstrap";
import { AdminModel } from "../models/admin.model";

/** Sets or replaces KEY=value lines in an env file. */
async function saveSettings(path: URL, values: Record<string, string>) {
  let text = (await readFile(path, "utf8")).replace(/\r\n/g, "\n").trimEnd();
  for (const [key, value] of Object.entries(values)) {
    const line = `${key}=${value}`;
    const existing = new RegExp(`^${key}=.*$`, "m");
    text = existing.test(text)
      ? text.replace(existing, () => line)
      : `${text}\n${line}`;
  }
  await writeFile(path, `${text}\n`);
}

/**
 * Creates the first admin from ADMIN_EMAIL (or OWNER_EMAIL) and ADMIN_PASSWORD.
 * With no password set, a random one is generated and saved in the ignored
 * .env file. It is never printed or kept in the code.
 */
export async function seedAdmin(envFile: URL): Promise<string> {
  const email = process.env.ADMIN_EMAIL || process.env.OWNER_EMAIL;
  if (!email || !z.email().safeParse(email).success) {
    return "Admin skipped: set ADMIN_EMAIL in backend/.env";
  }
  if (await AdminModel.exists({ email: email.toLowerCase() })) {
    return "Admin already exists: left unchanged.";
  }

  const given = process.env.ADMIN_PASSWORD;
  if (given && given.length < 12) {
    return "Admin skipped: ADMIN_PASSWORD needs at least 12 characters";
  }
  const password = given || randomBytes(15).toString("base64url");
  // Saved first, so an account can never exist with a password nobody has.
  await saveSettings(envFile, { ADMIN_EMAIL: email, ADMIN_PASSWORD: password });
  await createSuperAdmin({
    email,
    password,
    firstName: "Salon",
    lastName: "Admin",
  });
  return "Super admin created. See ADMIN_EMAIL and ADMIN_PASSWORD in backend/.env";
}
