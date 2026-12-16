import { randomBytes } from "node:crypto";
import {
  ACTIONS,
  AdminModel,
  AdminTypeModel,
  RESOURCES,
} from "../models/admin.model";
import { hashPassword } from "./auth.service";

// A read-only demo account for showing the dashboard to future clients.
// It signs in with the "Try the demo" button, never with a password, cannot
// change anything, and sees customers' names, phones and emails hidden.

export const DEMO_EMAIL = "demo@demo.invalid";
const DEMO_ROLE = "Demo (read only)";

/** Creates the demo role and account, or turns them back on. */
export async function createDemoAccount(): Promise<void> {
  const privileges = RESOURCES.map((resource) => ({
    resource,
    ...Object.fromEntries(ACTIONS.map((action) => [action, action === "read"])),
  }));
  const role = await AdminTypeModel.findOneAndUpdate(
    { name: DEMO_ROLE },
    {
      isDemo: true,
      isSuper: false,
      privileges,
      isActive: true,
      isDeleted: false,
    },
    { upsert: true, new: true },
  );
  const exists = await AdminModel.exists({ email: DEMO_EMAIL });
  await AdminModel.updateOne(
    { email: DEMO_EMAIL },
    {
      firstName: "Demo",
      lastName: "Visitor",
      type: role._id,
      staff: null,
      isActive: true,
      isDeleted: false,
      // Nobody knows this password: the demo button is the only way in.
      ...(!exists && {
        passwordHash: await hashPassword(randomBytes(24).toString("hex")),
      }),
    },
    { upsert: true },
  );
}

/** The id of the active demo account, or null when there is none. */
export async function findDemoAccount(): Promise<string | null> {
  const roles = await AdminTypeModel.find({
    isDemo: true,
    isActive: true,
    isDeleted: false,
  })
    .select("_id")
    .lean();
  if (!roles.length) return null;
  const admin = await AdminModel.findOne({
    type: { $in: roles.map((role) => role._id) },
    isActive: true,
    isDeleted: false,
  })
    .select("_id")
    .lean();
  return admin ? String(admin._id) : null;
}

const hideWord = (word: string) => (word ? `${[...word][0]}•••` : word);

/** "Rima Haddad" → "R••• H•••". */
const hideName = (name: string) => name.split(/\s+/).map(hideWord).join(" ");

/** "+961 70 123 456" → "+961 •• ••• •56". */
const hidePhone = (phone: string) =>
  phone.replace(/\d(?=(?:\D*\d){2})/g, (digit, index) =>
    index < 4 && phone.startsWith("+") ? digit : "•",
  );

/** "rima@gmail.com" → "r•••@•••.com". */
const hideEmail = (email: string) => {
  const [user = "", domain = ""] = email.split("@");
  const ending = domain.slice(domain.lastIndexOf("."));
  return `${hideWord(user)}@•••${ending}`;
};

/**
 * Hides people's personal details in an API reply. A record with a phone or
 * email is a person (a customer or a message sender): its name is hidden too.
 * The salon's own contact details stay visible.
 */
export function hidePersonalData(body: unknown): unknown {
  const walk = (value: unknown, key?: string): unknown => {
    if (Array.isArray(value)) return value.map((item) => walk(item));
    if (!value || typeof value !== "object") return value;
    const record = { ...(value as Record<string, unknown>) };
    if (key !== "contact") {
      const person =
        typeof record.phone === "string" || typeof record.email === "string";
      if (typeof record.phone === "string")
        record.phone = hidePhone(record.phone);
      if (typeof record.email === "string")
        record.email = hideEmail(record.email);
      if (person && typeof record.name === "string") {
        record.name = hideName(record.name);
      }
    }
    for (const [name, child] of Object.entries(record)) {
      if (child && typeof child === "object") record[name] = walk(child, name);
    }
    return record;
  };
  // Through JSON first, so ids and dates are plain strings.
  return walk(JSON.parse(JSON.stringify(body ?? null)));
}
