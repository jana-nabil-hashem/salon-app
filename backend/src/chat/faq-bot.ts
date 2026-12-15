import dayjs from "dayjs";
import timezone from "dayjs/plugin/timezone";
import utc from "dayjs/plugin/utc";
import { type Locale, SALON_TIME_ZONE } from "../shared/constants";
import type { SalonData } from "./salon-data";

dayjs.extend(utc);
dayjs.extend(timezone);

/** Lowercase, no Arabic diacritics, one form of alef/yaa/taa marbuta. */
export function normalize(text: string): string {
  return text
    .toLowerCase()
    .replace(/[ً-ٰٟـ]/g, "")
    .replace(/[أإآ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه")
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim()
    .split(" ")
    .map(stripArabicPrefix)
    .join(" ");
}

/** "والاسعار" and "الاسعار" both become "اسعار", so keywords still match. */
function stripArabicPrefix(word: string): string {
  for (const prefix of ["وال", "بال", "لل", "ال"])
    if (word.startsWith(prefix) && word.length - prefix.length >= 3)
      return word.slice(prefix.length);
  return word;
}

type Topic =
  | "services"
  | "hours"
  | "location"
  | "contact"
  | "team"
  | "booking"
  | "greeting"
  | "thanks"
  | "goodbye";

// Words in English, Arabic and Lebanese Arabizi. Order matters: first match wins.
const KEYWORDS: [Topic, string[]][] = [
  [
    "booking",
    [
      "book",
      "booking",
      "appointment",
      "reserve",
      "reservation",
      "7jez",
      "7ajez",
      "e7jez",
      "ehjez",
      "hajez",
      "maw3ad",
      "mawed",
      "موعد",
      "احجز",
      "حجز",
      "احجزي",
    ],
  ],
  [
    "hours",
    [
      "hour",
      "hours",
      "open",
      "opening",
      "close",
      "closed",
      "closing",
      "time",
      "when",
      "today",
      "sa3a",
      "se3a",
      "sa3at",
      "sa3et",
      "aya se3a",
      "ayya se3a",
      "emta",
      "imta",
      "fete7",
      "fet7in",
      "fat7in",
      "fete7in",
      "msakkar",
      "msakar",
      "msakrin",
      "working",
      "shaghal",
      "shaghalin",
      "فاتحين",
      "شغالين",
      "ساعات",
      "ساعه",
      "دوام",
      "مفتوح",
      "مسكر",
      "مغلق",
      "امتى",
      "متى",
      "وقت",
    ],
  ],
  [
    "services",
    [
      "service",
      "services",
      "price",
      "prices",
      "cost",
      "how much",
      "menu",
      "treatment",
      "khadamet",
      "khadamat",
      "se3r",
      "si3r",
      "as3ar",
      "asaar",
      "adde",
      "addesh",
      "addeh",
      "2adde",
      "2addesh",
      "bi kam",
      "bkam",
      "خدمات",
      "خدمه",
      "سعر",
      "اسعار",
      "قديش",
      "بكم",
      "كم",
    ],
  ],
  [
    "location",
    [
      "where",
      "location",
      "address",
      "map",
      "directions",
      "wen",
      "wein",
      "wayn",
      "mawka3",
      "mawke3",
      "3enwen",
      "3inwen",
      "enwen",
      "وين",
      "عنوان",
      "موقع",
      "مكان",
      "خريطه",
    ],
  ],
  [
    "contact",
    [
      "contact",
      "phone",
      "call",
      "number",
      "whatsapp",
      "whats",
      "instagram",
      "insta",
      "facebook",
      "tiktok",
      "email",
      "ra2em",
      "rakem",
      "ra2m",
      "telephone",
      "tel",
      "رقم",
      "تلفون",
      "هاتف",
      "واتساب",
      "انستغرام",
      "تواصل",
      "اتصل",
    ],
  ],
  [
    "team",
    [
      "team",
      "staff",
      "stylist",
      "stylists",
      "who",
      "artist",
      "employees",
      "meen",
      "banet",
      "el sabaya",
      "فريق",
      "موظفين",
      "مين",
      "الصبايا",
    ],
  ],
  [
    "greeting",
    [
      "hi",
      "hello",
      "hey",
      "good morning",
      "good evening",
      "marhaba",
      "mar7aba",
      "salam",
      "ahla",
      "ahlan",
      "hala",
      "kifek",
      "kifik",
      "مرحبا",
      "السلام",
      "اهلا",
      "هلا",
      "كيفك",
    ],
  ],
  [
    "thanks",
    [
      "thanks",
      "thank you",
      "thx",
      "merci",
      "shukran",
      "chokran",
      "yislamo",
      "ysalmo",
      "شكرا",
      "يسلمو",
      "مرسي",
    ],
  ],
  [
    "goodbye",
    [
      "bye",
      "goodbye",
      "ciao",
      "see you",
      "ma3 salame",
      "ma3 el salame",
      "bye bye",
      "باي",
      "مع السلامه",
      "يلا باي",
    ],
  ],
];

/** Words for common categories, keyed by the category's English name. */
const CATEGORY_WORDS: Record<string, string[]> = {
  hair: ["hair", "sha3r", "sha3er", "sha3ar", "shaar", "شعر"],
  nails: [
    "nail",
    "nails",
    "ewfer",
    "dawafer",
    "dawefer",
    "adafer",
    "ضوافر",
    "اظافر",
    "اظفار",
  ],
  face: ["face", "skin", "wej", "wejj", "wesh", "وجه", "بشره"],
  makeup: ["makeup", "make up", "mekyej", "makyaj", "mikyaj", "مكياج", "ميكاب"],
};

// "Are you open today / now / tomorrow?"
const TODAY_WORDS = [
  "today",
  "now",
  "tonight",
  "lyom",
  "el yom",
  "elyom",
  "alyom",
  "halla2",
  "hala2",
  "halla",
  "hla2",
  "اليوم",
  "هلق",
  "الان",
];
const TOMORROW_WORDS = ["tomorrow", "bukra", "bokra", "bkra", "بكرا", "بكره"];

/** True when a and b differ by one added or missing letter ("adress"). */
function oneLetterApart(a: string, b: string): boolean {
  const [short, long] = a.length < b.length ? [a, b] : [b, a];
  if (long.length - short.length !== 1) return false;
  for (let i = 0; i < long.length; i++)
    if (long.slice(0, i) + long.slice(i + 1) === short) return true;
  return false;
}

export function hasWord(text: string, word: string): boolean {
  const target = normalize(word);
  if (` ${text} `.includes(` ${target} `)) return true;
  // Forgive one missing or extra letter in longer single words only, so
  // short words like "hour" and "your" are never confused.
  if (target.length < 6 || target.includes(" ")) return false;
  return text.split(" ").some((w) => oneLetterApart(w, target));
}

function findTopics(text: string): Topic[] {
  return KEYWORDS.filter(([, words]) =>
    words.some((word) => hasWord(text, word)),
  ).map(([topic]) => topic);
}

export function findCategory(
  text: string,
  data: SalonData,
): SalonData["services"] | null {
  const matches = data.services.filter((s) =>
    s.categoryNames.some(
      (name) =>
        hasWord(text, name) ||
        (CATEGORY_WORDS[name.toLowerCase()] ?? []).some((w) =>
          hasWord(text, w),
        ),
    ),
  );
  return matches.length ? matches : null;
}

export type Day = "today" | "tomorrow";

export function findDay(text: string): Day | null {
  if (TOMORROW_WORDS.some((w) => hasWord(text, w))) return "tomorrow";
  if (TODAY_WORDS.some((w) => hasWord(text, w))) return "today";
  return null;
}

const T = {
  en: {
    greeting: (name: string) =>
      `Hi! Welcome${name ? ` to ${name}` : ""} 💕 I can tell you about our services and prices, opening hours, location, contact details and team. What would you like to know?`,
    thanks: "You're welcome! Anything else I can help with?",
    servicesTitle: "Our services:",
    service: (name: string, price: number, minutes: number) =>
      `${name}: $${price} (about ${minutes} min).`,
    serviceLine: (name: string, price: number, minutes: number) =>
      `• ${name}: $${price} · ${minutes} min`,
    hoursTitle: "Opening hours:",
    closed: "Closed",
    holidays: "We are also closed on:",
    location: (address: string) => `You can find us in ${address}.`,
    noLocation: "Please contact the salon for directions.",
    contactTitle: "You can reach us here:",
    noContact:
      "Contact details will be added soon. In the meantime, you can book online on the booking page.",
    teamTitle: "Our team:",
    booking:
      "You can book online in a few steps: pick a service, a stylist and a free time on the booking page: /book",
    bookService: (name: string, link: string) =>
      `You can book ${name} online here: ${link}`,
    goodbye: "Thank you for visiting! See you soon 💕",
    dayName: { today: "Today", tomorrow: "Tomorrow" },
    openOn: (day: string, weekday: string, hours: string) =>
      `${day} (${weekday}) we're open ${hours}.`,
    closedOn: (day: string, weekday: string) =>
      `${day} (${weekday}) we're closed.`,
    openNow: "We're open right now 💕",
    opensLater: (time: string) => `We open at ${time}.`,
    closedForToday: "We've already closed for today.",
    fallback:
      "Sorry, I didn't understand that. I can help with services and prices, opening hours, location, contact details, the team or booking.",
    askSalon: "For anything else, please contact the salon:",
  },
  ar: {
    greeting: (name: string) =>
      `أهلاً وسهلاً${name ? ` في ${name}` : ""} 💕 فيني خبرك عن الخدمات والأسعار، ساعات العمل، العنوان، أرقام التواصل والفريق. شو حابة تعرفي؟`,
    thanks: "تكرمي! في شي تاني فيني ساعدك فيه؟",
    servicesTitle: "خدماتنا:",
    service: (name: string, price: number, minutes: number) =>
      `${name}: ${price}$ (حوالي ${minutes} دقيقة).`,
    serviceLine: (name: string, price: number, minutes: number) =>
      `• ${name}: ${price}$ · ${minutes} دقيقة`,
    hoursTitle: "ساعات العمل:",
    closed: "مسكّر",
    holidays: "ومسكّرين كمان بهالتواريخ:",
    location: (address: string) => `عنواننا: ${address}.`,
    noLocation: "تواصلي مع الصالون لتعرفي الطريق.",
    contactTitle: "فيكي تتواصلي معنا هون:",
    noContact:
      "رح نضيف أرقام التواصل قريباً. بهالوقت فيكي تحجزي أونلاين من صفحة الحجز.",
    teamTitle: "فريقنا:",
    booking:
      "فيكي تحجزي أونلاين بخطوات بسيطة: اختاري الخدمة والموظفة والوقت من صفحة الحجز: /book",
    bookService: (name: string, link: string) =>
      `فيكي تحجزي ${name} أونلاين من هون: ${link}`,
    goodbye: "شكراً لزيارتك! منشوفك قريباً 💕",
    dayName: { today: "اليوم", tomorrow: "بكرا" },
    openOn: (day: string, weekday: string, hours: string) =>
      `${day} (${weekday}) فاتحين من ${hours}.`,
    closedOn: (day: string, weekday: string) => `${day} (${weekday}) مسكّرين.`,
    openNow: "نحنا فاتحين هلق 💕",
    opensLater: (time: string) => `منفتح الساعة ${time}.`,
    closedForToday: "سكّرنا لليوم.",
    fallback:
      "عذراً، ما فهمت عليكي. فيني ساعدك بالخدمات والأسعار، ساعات العمل، العنوان، أرقام التواصل، الفريق أو الحجز.",
    askSalon: "لأي سؤال تاني، تواصلي مع الصالون:",
  },
} as const;

function contactLines(data: SalonData): string[] {
  return data.contact.map((item) => `• ${item.label}: ${item.value}`);
}

/** "Today (Friday) we're open 09:00 - 19:00. We're open right now." */
function dayAnswer(
  day: Day,
  locale: Locale,
  data: SalonData,
  now: Date,
): string {
  const t = T[locale];
  const local = dayjs(now)
    .tz(SALON_TIME_ZONE)
    .add(day === "tomorrow" ? 1 : 0, "day");
  const weekday = data.hours[local.day()]?.day ?? "";
  const label = t.dayName[day];
  const open = data.holidays.includes(local.format("YYYY-MM-DD"))
    ? undefined
    : data.openingHours.find((h) => h.day === local.day());
  if (!open) return t.closedOn(label, weekday);

  const line = t.openOn(label, weekday, `${open.opens} - ${open.closes}`);
  if (day === "tomorrow") return line;
  const time = local.format("HH:mm");
  if (time < open.opens) return `${line} ${t.opensLater(open.opens)}`;
  if (time >= open.closes) return `${line} ${t.closedForToday}`;
  return `${line} ${t.openNow}`;
}

/** Topics answered with salon information, in the order replies list them. */
const ANSWER_ORDER: Topic[] = [
  "services",
  "hours",
  "location",
  "contact",
  "team",
  "booking",
];

/** The one service a message names, such as "addesh el blow dry". */
export function findService(
  text: string,
  data: SalonData,
): SalonData["services"][number] | undefined {
  return data.services.find((s) => s.names.some((name) => hasWord(text, name)));
}

/**
 * Answers common questions without AI, from the salon's own data. One message
 * can ask several things ("prices and hours"); each gets its own paragraph.
 */
export function faqReply(
  message: string,
  locale: Locale,
  data: SalonData,
  now: Date = new Date(),
): string {
  return faqAnswer(message, locale, data, now).text;
}

/** The reply, and whether the bot understood the question at all. */
export function faqAnswer(
  message: string,
  locale: Locale,
  data: SalonData,
  now: Date = new Date(),
): { text: string; understood: boolean } {
  const text = answer(message, locale, data, now);
  return { text, understood: !text.startsWith(T[locale].fallback) };
}

function answer(
  message: string,
  locale: Locale,
  data: SalonData,
  now: Date,
): string {
  const t = T[locale];
  const text = normalize(message);
  const topics = findTopics(text);
  const asked = ANSWER_ORDER.filter((topic) => topics.includes(topic));

  // A question that names one service gets just that service.
  const service = findService(text, data);
  if (service && asked.every((topic) => topic === "services"))
    return t.service(service.name, service.price, service.minutes);

  // An FAQ whose question shares most of its words with the message.
  const faq = data.faqs.find((f) => {
    const words = normalize(f.question)
      .split(" ")
      .filter((w) => w.length > 3);
    const hits = words.filter((w) => hasWord(text, w)).length;
    return words.length > 0 && hits / words.length >= 0.6;
  });
  if (faq) return faq.answer;

  const category = service ? null : findCategory(text, data);
  const day = findDay(text);
  const parts: string[] = [];

  // "Nails?" or "bade 7jez nails" lists that category's services.
  if (service)
    parts.push(t.service(service.name, service.price, service.minutes));
  else if (category)
    parts.push(
      category.map((s) => t.serviceLine(s.name, s.price, s.minutes)).join("\n"),
    );

  for (const topic of asked) {
    switch (topic) {
      case "services":
        if (!service && !category)
          parts.push(
            [
              t.servicesTitle,
              ...data.services.map((s) =>
                t.serviceLine(s.name, s.price, s.minutes),
              ),
            ].join("\n"),
          );
        break;
      case "hours":
        parts.push(
          day
            ? dayAnswer(day, locale, data, now)
            : [
                t.hoursTitle,
                ...data.hours.map((h) => `• ${h.day}: ${h.hours ?? t.closed}`),
                ...(data.holidays.length
                  ? [t.holidays, data.holidays.join(", ")]
                  : []),
              ].join("\n"),
        );
        break;
      case "location": {
        const map = data.contact.find((c) => c.label === "Map");
        parts.push(
          [
            data.address ? t.location(data.address) : t.noLocation,
            ...(map ? [map.value] : []),
          ].join("\n"),
        );
        break;
      }
      case "contact":
        parts.push(
          data.contact.length
            ? [t.contactTitle, ...contactLines(data)].join("\n")
            : t.noContact,
        );
        break;
      case "team":
        parts.push(
          [
            t.teamTitle,
            ...data.team.map(
              (m) => `• ${m.name}${m.role ? ` (${m.role})` : ""}`,
            ),
          ].join("\n"),
        );
        break;
      case "booking":
        parts.push(
          service
            ? t.bookService(service.name, `/book?service=${service.id}`)
            : t.booking,
        );
        break;
    }
  }
  // "Bukra?" alone asks whether the salon is open that day.
  if (!parts.length && day) parts.push(dayAnswer(day, locale, data, now));
  if (parts.length) return parts.join("\n\n");

  // Small talk only when nothing else was asked.
  if (topics.includes("greeting")) return t.greeting(data.name);
  if (topics.includes("thanks")) return t.thanks;
  if (topics.includes("goodbye")) return t.goodbye;
  return data.contact.length
    ? [t.fallback, "", t.askSalon, ...contactLines(data)].join("\n")
    : t.fallback;
}
