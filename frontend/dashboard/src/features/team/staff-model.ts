import { z } from "zod";
import { fromSalonInput, toSalonInput } from "@/lib/format";
import { localized, optionalString, pack, packRequired } from "@/lib/localized";
import { dayHoursSchema, fromWeek, toWeek } from "@/lib/week";

export const staffSchema = z.object({
  _id: z.string(),
  name: localized,
  role: localized,
  bio: localized,
  image: optionalString,
  services: z.array(z.string()).default([]),
  weeklyHours: z.array(dayHoursSchema).default([]),
  timeOff: z
    .array(
      z.object({ from: z.string(), to: z.string(), reason: optionalString }),
    )
    .default([]),
  isActive: z.boolean().default(true),
});
export type Staff = z.output<typeof staffSchema>;

export const toForm = (staff?: Staff) => ({
  name: staff?.name ?? { en: "", ar: "" },
  role: staff?.role ?? { en: "", ar: "" },
  bio: staff?.bio ?? { en: "", ar: "" },
  image: staff?.image ?? "",
  services: staff?.services ?? [],
  week: toWeek(staff?.weeklyHours ?? []),
  timeOff: (staff?.timeOff ?? []).map((off) => ({
    key: crypto.randomUUID(),
    from: toSalonInput(off.from),
    to: toSalonInput(off.to),
    reason: off.reason,
  })),
  isActive: staff?.isActive ?? true,
});
export type StaffForm = ReturnType<typeof toForm>;

/** Converts the form to the API body. Throws a readable error. */
export function toBody(form: StaffForm) {
  const timeOff = form.timeOff.map((off) => {
    if (!off.from || !off.to || off.from >= off.to) {
      throw new Error("Each time off needs a start and a later end.");
    }
    const reason = off.reason.trim();
    return {
      from: fromSalonInput(off.from),
      to: fromSalonInput(off.to),
      ...(reason && { reason }),
    };
  });
  return {
    name: packRequired(form.name, "Name"),
    role: pack(form.role, "Role") ?? null,
    bio: pack(form.bio, "About") ?? null,
    image: form.image,
    services: form.services,
    weeklyHours: fromWeek(form.week),
    timeOff,
    isActive: form.isActive,
  };
}
