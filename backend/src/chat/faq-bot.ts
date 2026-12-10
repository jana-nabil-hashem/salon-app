import type { Locale } from "../shared/constants";
import type { SalonData } from "./salon-data";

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
  | "thanks";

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
      "msakkar",
      "msakar",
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
];

function hasWord(text: string, word: string): boolean {
  return ` ${text} `.includes(` ${normalize(word)} `);
}

function findTopic(text: string): Topic | null {
  for (const [topic, words] of KEYWORDS)
    if (words.some((word) => hasWord(text, word))) return topic;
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
      "You can book online in a few steps: pick a service, a stylist and a free time on the booking page (/book).",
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
      "فيكي تحجزي أونلاين بخطوات بسيطة: اختاري الخدمة والموظفة والوقت من صفحة الحجز (/book).",
    fallback:
      "عذراً، ما فهمت عليكي. فيني ساعدك بالخدمات والأسعار، ساعات العمل، العنوان، أرقام التواصل، الفريق أو الحجز.",
    askSalon: "لأي سؤال تاني، تواصلي مع الصالون:",
  },
} as const;

function contactLines(data: SalonData): string[] {
  return data.contact.map((item) => `• ${item.label}: ${item.value}`);
}

/** Answers common questions without AI, from the salon's own data. */
export function faqReply(
  message: string,
  locale: Locale,
  data: SalonData,
): string {
  const t = T[locale];
  const text = normalize(message);

  // A question that names one service gets just that service.
  const service = data.services.find((s) =>
    s.names.some((name) => hasWord(text, name)),
  );
  const topic = findTopic(text);
  if (service && (topic === null || topic === "services"))
    return t.service(service.name, service.price, service.minutes);

  // An FAQ whose question shares most of its words with the message.
  const faq = data.faqs.find((f) => {
    const words = normalize(f.question)
      .split(" ")
      .filter((w) => w.length > 3);
    const hits = words.filter((w) => hasWord(text, w)).length;
    return words.length > 0 && hits / words.length >= 0.6;
  });
  if (faq && topic !== "greeting") return faq.answer;

  switch (topic) {
    case "greeting":
      return t.greeting(data.name);
    case "thanks":
      return t.thanks;
    case "services":
      return [
        t.servicesTitle,
        ...data.services.map((s) => t.serviceLine(s.name, s.price, s.minutes)),
      ].join("\n");
    case "hours":
      return [
        t.hoursTitle,
        ...data.hours.map((h) => `• ${h.day}: ${h.hours ?? t.closed}`),
        ...(data.holidays.length ? [t.holidays, data.holidays.join(", ")] : []),
      ].join("\n");
    case "location": {
      const map = data.contact.find((c) => c.label === "Map");
      return [
        data.address ? t.location(data.address) : t.noLocation,
        ...(map ? [map.value] : []),
      ].join("\n");
    }
    case "contact":
      return data.contact.length
        ? [t.contactTitle, ...contactLines(data)].join("\n")
        : t.noContact;
    case "team":
      return [
        t.teamTitle,
        ...data.team.map((m) => `• ${m.name}${m.role ? ` (${m.role})` : ""}`),
      ].join("\n");
    case "booking":
      return t.booking;
    default:
      return data.contact.length
        ? [t.fallback, "", t.askSalon, ...contactLines(data)].join("\n")
        : t.fallback;
  }
}
