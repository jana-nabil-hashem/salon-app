// Creates the first CMS admin. Run it yourself: the password is shown only to you.
//   npm run admin:create -- you@example.com First Last
//   npm run admin:create -- you@example.com First Last --reset-password
import { randomBytes } from "node:crypto";
import { z } from "zod";
import { createSuperAdmin } from "../src/admin/bootstrap";
import { connectDatabase, disconnectDatabase } from "../src/db/connect";

const args = process.argv.slice(2).filter((arg) => arg !== "--reset-password");
const reset = process.argv.includes("--reset-password");
const [email, firstName = "Salon", lastName = "Admin"] = args;
const uri = process.env.MONGODB_URI;

if (!z.email().safeParse(email).success || !email) {
  console.error("Usage: npm run admin:create -- you@example.com First Last");
  process.exit(1);
}
if (!uri) throw new Error("Set MONGODB_URI in backend/.env");

const password = randomBytes(15).toString("base64url");
try {
  await connectDatabase(uri);
  const result = await createSuperAdmin(
    { email, firstName, lastName, password },
    reset,
  );
  if (result === "exists") {
    console.log(
      "That admin already exists. Add --reset-password to replace the password.",
    );
  } else {
    console.log(
      `Super admin ${result}.\n\n  Email:    ${email}\n  Password: ${password}\n`,
    );
    console.log(
      "Save this password now: it is not stored and cannot be shown again.",
    );
  }
} finally {
  await disconnectDatabase();
}
