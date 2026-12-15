import dayjs from "dayjs";
import timezone from "dayjs/plugin/timezone";
import utc from "dayjs/plugin/utc";
import { type Locale, SALON_TIME_ZONE } from "../shared/constants";
import {
  type Day,
  findCategory,
  findDay,
  findService,
  hasWord,
  normalize,
} from "./faq-bot";
import type { SalonData } from "./salon-data";

dayjs.extend(utc);
dayjs.extend(timezone);

/** A service shown as a small card with a Book button in the chat. */
export interface ChatCard {
  id: string;
  name: string;
  price: number;
  originalPrice: number | null;
  minutes: number;
}

/** Free start times of one service on one salon day, with any stylist. */
export interface ChatSlots {
  serviceId: string;
  serviceName: string;
  date: string;
  starts: string[];
}

export interface ChatAnswer {
  reply: string;
  cards?: ChatCard[];
  slots?: ChatSlots;
  /** A WhatsApp link to the salon, when the bot cannot help. */
  whatsapp?: string;
}

/** Loads the free starts (ISO times) of a service on a "YYYY-MM-DD" day. */
export type SlotLoader = (serviceId: string, date: string) => Promise<string[]>;

const MAX_CARDS = 8;
const MAX_STARTS = 8;
/** How many days ahead the bot looks for a free time. */
const SEARCH_DAYS = 7;

const AVAILABILITY_WORDS = [
  "available",
  "availability",
  "free",
  "slot",
  "slots",
  "spot",
  "free time",
  "any time",
  "fadi",
  "fade",
  "fadye",
  "fadyin",
  "fi maw3ad",
  "fi mawed",
  "fi wa2t",
  "fi wa2et",
  "fi mahal",
  "في موعد",
  "في وقت",
  "في محل",
  "فاضي",
  "فاضيه",
  "متاح",
  "متوفر",
  "مواعيد",
];

const OFFER_WORDS = [
  "offer",
  "offers",
  "deal",
  "deals",
  "discount",
  "discounts",
  "sale",
  "promo",
  "promotion",
  "3ard",
  "3orod",
  "3roud",
  "3roud",
  "khasm",
  "khasem",
  "عرض",
  "عروض",
  "خصم",
  "حسم",
  "تنزيلات",
];

const T = {
  en: {
    which:
      "Which service would you like? For example: “free times tomorrow for a blow dry”.",
    freeOn: (service: string, day: string) =>
      `Free times for ${service} ${day}. Tap a time to book it:`,
    noneThatDay: (day: string) => `Sorry, nothing is free ${day}.`,
    noneSoon: (service: string) =>
      `Sorry, there are no free times for ${service} in the next ${SEARCH_DAYS} days. Please message the salon.`,
    offers: "Our current offers:",
    noOffers:
      "There are no offers right now. Have a look at our services and prices:",
    today: "today",
    tomorrow: "tomorrow",
    on: (label: string) => `on ${label}`,
  },
  ar: {
    which: "أي خدمة بدك؟ مثلاً: «في مواعيد فاضية بكرا لـ blow dry؟»",
    freeOn: (service: string, day: string) =>
      `الأوقات الفاضية لـ ${service} ${day}. اضغطي على الوقت لتحجزي:`,
    noneThatDay: (day: string) => `للأسف ما في شي فاضي ${day}.`,
    noneSoon: (service: string) =>
      `للأسف ما في أوقات فاضية لـ ${service} بالـ${SEARCH_DAYS} أيام الجايين. ابعتيلنا رسالة.`,
    offers: "العروض هلّق:",
    noOffers: "ما في عروض هلّق. هيدي خدماتنا وأسعارها:",
    today: "اليوم",
    tomorrow: "بكرا",
    on: (label: string) => `نهار ${label}`,
  },
} as const;

const asks = (text: string, words: readonly string[]) =>
  words.some((word) => hasWord(text, word));

function card(service: SalonData["services"][number]): ChatCard {
  return {
    id: service.id,
    name: service.name,
    price: service.price,
    originalPrice: service.originalPrice ?? null,
    minutes: service.minutes,
  };
}

/** "today", "tomorrow" or "on Thu 17 Dec", for a salon day. */
function dayLabel(date: dayjs.Dayjs, now: dayjs.Dayjs, locale: Locale) {
  const t = T[locale];
  const diff = date.startOf("day").diff(now.startOf("day"), "day");
  if (diff === 0) return t.today;
  if (diff === 1) return t.tomorrow;
  const label = new Intl.DateTimeFormat(
    locale === "ar" ? "ar-LB-u-nu-latn" : "en-US",
    { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" },
  ).format(new Date(`${date.format("YYYY-MM-DD")}T12:00:00Z`));
  return t.on(label);
}

/** The salon's WhatsApp as a wa.me link, if it has one. */
export function whatsappLink(data: SalonData): string | undefined {
  const value = data.contact.find((c) => c.label === "WhatsApp")?.value;
  if (!value) return undefined;
  if (/^https?:\/\//.test(value)) return value;
  const digits = value.replace(/\D/g, "");
  return digits ? `https://wa.me/${digits}` : undefined;
}

/** True when the visitor asks for a free time ("fi maw3ad bokra?"). */
export function asksAvailability(message: string): boolean {
  return asks(normalize(message), AVAILABILITY_WORDS);
}

/**
 * Finds the first free times for the service the visitor named, on the day
 * she asked for or the next days after it. Checks real availability.
 */
export async function availabilityAnswer(
  message: string,
  locale: Locale,
  data: SalonData,
  loadSlots: SlotLoader,
  now: Date = new Date(),
): Promise<ChatAnswer> {
  const t = T[locale];
  const text = normalize(message);
  const service = findService(text, data);
  if (!service) {
    const category = findCategory(text, data);
    return {
      reply: t.which,
      ...(category && { cards: category.slice(0, MAX_CARDS).map(card) }),
    };
  }

  const today = dayjs(now).tz(SALON_TIME_ZONE);
  const asked: Day | null = findDay(text);
  const first = asked === "tomorrow" ? today.add(1, "day") : today;
  for (let offset = 0; offset < SEARCH_DAYS; offset++) {
    const day = first.add(offset, "day");
    const date = day.format("YYYY-MM-DD");
    const starts = await loadSlots(service.id, date).catch(() => []);
    if (!starts.length) continue;
    const found = t.freeOn(service.name, dayLabel(day, today, locale));
    const missed =
      asked && offset > 0
        ? `${t.noneThatDay(dayLabel(first, today, locale))} `
        : "";
    return {
      reply: missed + found,
      slots: {
        serviceId: service.id,
        serviceName: service.name,
        date,
        starts: starts.slice(0, MAX_STARTS),
      },
    };
  }
  const whatsapp = whatsappLink(data);
  return { reply: t.noneSoon(service.name), ...(whatsapp && { whatsapp }) };
}

/** True when the visitor asks about offers or discounts. */
export function asksOffers(message: string): boolean {
  return asks(normalize(message), OFFER_WORDS);
}

/** The services on offer now, as cards; all services when there are none. */
export function offersAnswer(locale: Locale, data: SalonData): ChatAnswer {
  const t = T[locale];
  const onOffer = data.services.filter((s) => s.originalPrice != null);
  return onOffer.length
    ? { reply: t.offers, cards: onOffer.slice(0, MAX_CARDS).map(card) }
    : {
        reply: t.noOffers,
        cards: data.services.slice(0, MAX_CARDS).map(card),
      };
}

/** Cards for the one service or the category a message names, if any. */
export function cardsFor(
  message: string,
  data: SalonData,
): ChatCard[] | undefined {
  const text = normalize(message);
  const service = findService(text, data);
  if (service) return [card(service)];
  const category = findCategory(text, data);
  return category ? category.slice(0, MAX_CARDS).map(card) : undefined;
}
