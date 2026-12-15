import { localize } from "../models/common";
import { FaqModel } from "../models/content.model";
import { ServiceModel, servicePrice } from "../models/service.model";
import { SettingsModel } from "../models/settings.model";
import { StaffMemberModel } from "../models/staff-member.model";
import type { Locale } from "../shared/constants";

const DAY_NAMES: Record<Locale, readonly string[]> = {
  en: [
    "Sunday",
    "Monday",
    "Tuesday",
    "Wednesday",
    "Thursday",
    "Friday",
    "Saturday",
  ],
  ar: ["الأحد", "الإثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"],
};

export interface SalonData {
  name: string;
  address: string;
  contact: { label: string; value: string }[];
  hours: { day: string; hours: string | null }[];
  /** Opening times by weekday (0 = Sunday), "HH:mm" in salon time. */
  openingHours: { day: number; opens: string; closes: string }[];
  /** Closed dates, "YYYY-MM-DD" in salon time. */
  holidays: string[];
  services: {
    id: string;
    names: string[];
    /** The category in every language, to match questions like "nails". */
    categoryNames: string[];
    name: string;
    category: string;
    price: number;
    /** The usual price while the service is on offer. */
    originalPrice?: number | null;
    minutes: number;
  }[];
  team: { name: string; role: string }[];
  faqs: { question: string; answer: string }[];
}

/** Everything the chat may tell visitors, read fresh from the database. */
export async function loadSalon(locale: Locale): Promise<SalonData> {
  const [settings, services, team, faqs] = await Promise.all([
    SettingsModel.findOne({ key: "salon" }).lean(),
    ServiceModel.find({ isActive: true, isDeleted: false })
      .sort({ order: 1 })
      .lean(),
    StaffMemberModel.find({ isActive: true, isDeleted: false }).lean(),
    FaqModel.find({ isPublished: true, isDeleted: false }).lean(),
  ]);
  const c = settings?.contact;
  const social = settings?.social ?? {};
  const contact = [
    { label: "Phone", value: c?.phone },
    { label: "WhatsApp", value: c?.whatsapp },
    { label: "Email", value: c?.email },
    { label: "Map", value: c?.mapUrl },
    { label: "Instagram", value: social.instagram },
    { label: "Facebook", value: social.facebook },
    { label: "TikTok", value: social.tiktok },
  ].filter((item): item is { label: string; value: string } => !!item.value);

  return {
    name: localize(settings?.salonName, locale),
    address: localize(c?.address, locale),
    contact,
    hours: DAY_NAMES[locale].map((day, index) => {
      const open = settings?.openingHours.find((h) => h.day === index);
      return { day, hours: open ? `${open.opens} - ${open.closes}` : null };
    }),
    openingHours: (settings?.openingHours ?? []).map(
      ({ day, opens, closes }) => ({ day, opens, closes }),
    ),
    holidays: settings?.holidays ?? [],
    services: services.map((s) => ({
      id: String(s._id),
      names: [s.name.en, s.name.ar].filter((n): n is string => !!n),
      categoryNames: [s.category?.en, s.category?.ar].filter(
        (n): n is string => !!n,
      ),
      name: localize(s.name, locale),
      category: localize(s.category, locale),
      ...servicePrice(s),
      minutes: s.durationMinutes,
    })),
    team: team.map((m) => ({
      name: localize(m.name, locale),
      role: localize(m.role, locale),
    })),
    faqs: faqs.map((f) => ({
      question: localize(f.question, locale),
      answer: localize(f.answer, locale),
    })),
  };
}

/** The salon data as text for the AI assistant's instructions. */
export function salonFactsText(data: SalonData): string {
  const lines: string[] = [];
  if (data.name) lines.push(`Salon name: ${data.name}`);
  if (data.address) lines.push(`Address: ${data.address}`);
  for (const item of data.contact) lines.push(`${item.label}: ${item.value}`);
  lines.push("", "Opening hours (Asia/Beirut):");
  for (const h of data.hours) lines.push(`- ${h.day}: ${h.hours ?? "closed"}`);
  if (data.holidays.length)
    lines.push(`Closed dates: ${data.holidays.join(", ")}`);
  lines.push("", "Services (name | category | price USD | minutes):");
  for (const s of data.services)
    lines.push(
      `- ${s.name} | ${s.category || "-"} | ${s.price}${s.originalPrice ? ` (on offer, usually ${s.originalPrice})` : ""} | ${s.minutes}`,
    );
  lines.push("", "Team:");
  for (const m of data.team)
    lines.push(`- ${m.name}${m.role ? ` (${m.role})` : ""}`);
  if (data.faqs.length) {
    lines.push("", "Frequently asked questions:");
    for (const f of data.faqs) lines.push(`Q: ${f.question}`, `A: ${f.answer}`);
  }
  return lines.join("\n");
}
