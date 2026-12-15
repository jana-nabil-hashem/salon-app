import Anthropic from "@anthropic-ai/sdk";
import type { Locale } from "../shared/constants";
import { AppError } from "../utils/app-error";
import { logger } from "../utils/logger";
import {
  asksAvailability,
  asksOffers,
  availabilityAnswer,
  type ChatAnswer,
  cardsFor,
  offersAnswer,
  type SlotLoader,
  whatsappLink,
} from "./chat-extras";
import { faqAnswer } from "./faq-bot";
import { loadSalon, salonFactsText } from "./salon-data";

export interface ChatTurn {
  role: "user" | "assistant";
  content: string;
}

const MODEL = "claude-opus-5-5";

const RULES = `You are the friendly assistant on the salon's website. You help visitors with questions about the salon: services, prices, durations, the team, opening hours, location and contact details, and how to book.

Rules:
- Answer only from the salon information below. If something is not there, say you don't know and suggest contacting the salon (give the phone or WhatsApp if listed).
- Never invent prices, services, staff, hours or availability. You cannot make, change or cancel bookings: send visitors to the booking page (/book) for that. For free times, tell them to ask you like "free times tomorrow for a blow dry", or to use the booking page.
- Service cards with a Book button may be shown under your reply, so do not paste long price lists when one service or category is asked about.
- Reply in the visitor's language and dialect (English, Arabic, or Lebanese Arabic written in Latin letters).
- Keep replies short and warm: 1 to 4 sentences, plain text, no markdown headings or tables. Prices are in US dollars.
- Politely decline topics unrelated to the salon. Do not give medical advice; for allergies or skin conditions, suggest asking the salon directly.`;

/**
 * Answers website visitors' questions about the salon. With a Claude API key
 * it uses AI; without one (or when the API fails) it uses the free keyword bot.
 * Questions about free times and offers are always answered from real data.
 */
export function createChatService(
  client: Anthropic | null,
  loadSlots: SlotLoader,
) {
  return {
    mode: client ? ("ai" as const) : ("basic" as const),

    async reply(
      history: readonly ChatTurn[],
      locale: Locale,
    ): Promise<ChatAnswer> {
      const data = await loadSalon(locale);
      const last = history.at(-1)?.content ?? "";
      if (asksAvailability(last))
        return availabilityAnswer(last, locale, data, loadSlots);
      if (asksOffers(last)) return offersAnswer(locale, data);

      const cards = cardsFor(last, data);
      const basic = (): ChatAnswer => {
        const { text, understood } = faqAnswer(last, locale, data);
        const whatsapp = understood ? undefined : whatsappLink(data);
        return {
          reply: text,
          ...(cards && { cards }),
          ...(whatsapp && { whatsapp }),
        };
      };
      if (!client) return basic();

      try {
        const response = await client.beta.messages.create({
          model: MODEL,
          max_tokens: 1024,
          output_config: { effort: "low" },
          betas: ["server-side-fallback-2026-07-01"],
          fallbacks: "default",
          system: [
            { type: "text", text: RULES, cache_control: { type: "ephemeral" } },
            {
              type: "text",
              text: `Salon information:\n${salonFactsText(data)}`,
            },
          ],
          messages: history.map((turn) => ({ ...turn })),
        });
        const text = response.content
          .filter((block) => block.type === "text")
          .map((block) => block.text)
          .join("")
          .trim();
        if (response.stop_reason === "refusal" || !text) return basic();
        return { reply: text, ...(cards && { cards }) };
      } catch (error) {
        if (error instanceof Anthropic.RateLimitError)
          throw new AppError("chat_busy", 429);
        if (error instanceof Anthropic.AuthenticationError)
          logger.error("Claude API key is invalid (ANTHROPIC_API_KEY)");
        else if (error instanceof Anthropic.APIError)
          // For example: no credit left on the account.
          logger.error({ status: error.status }, "Claude API error");
        else throw error;
        return basic();
      }
    },
  };
}

export type ChatService = ReturnType<typeof createChatService>;
