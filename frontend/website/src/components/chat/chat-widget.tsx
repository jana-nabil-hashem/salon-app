"use client";

import { useLocale, useTranslations } from "next-intl";
import { type FormEvent, useEffect, useRef, useState } from "react";
import { Link, usePathname } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { formatPrice, formatTime, type Locale } from "@/shared";

interface ChatCard {
  readonly id: string;
  readonly name: string;
  readonly price: number;
  readonly originalPrice: number | null;
  readonly minutes: number;
}

interface ChatSlots {
  readonly serviceId: string;
  readonly serviceName: string;
  readonly starts: readonly string[];
}

/** What the bot can show under a reply, besides the text. */
interface Extras {
  readonly cards?: readonly ChatCard[];
  readonly slots?: ChatSlots;
  readonly whatsapp?: string;
}

interface Turn {
  readonly role: "user" | "assistant";
  readonly content: string;
  readonly extras?: Extras;
}

/** Keeps requests small: the server accepts at most 20 messages. */
const MAX_HISTORY = 19;
/** Shortcut questions; the bot recognizes each label in both languages. */
const QUICK = [
  "free",
  "offers",
  "services",
  "hours",
  "location",
  "contact",
  "team",
  "book",
] as const;

export function ChatWidget({ apiUrl }: { readonly apiUrl: string }) {
  const t = useTranslations("chat");
  const locale = useLocale();
  // The booking page has + Add buttons on the end side and a bar at the
  // bottom, so there the chat button sits on the other side, above the bar.
  const onBookingPage = usePathname() === "/book";
  const [enabled, setEnabled] = useState(false);
  const [open, setOpen] = useState(false);
  const [turns, setTurns] = useState<Turn[]>([]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // The button only shows when the salon has the assistant turned on.
  useEffect(() => {
    fetch(`${apiUrl}/api/v1/chat`)
      .then((res) => (res.ok ? res.json() : null))
      .then((body) => setEnabled(body?.data?.enabled === true))
      .catch(() => setEnabled(false));
  }, [apiUrl]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: scroll down when a message is added
  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight });
  }, [turns, busy]);

  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  if (!enabled) return null;

  function submit(event: FormEvent) {
    event.preventDefault();
    void send(draft);
  }

  async function send(message: string) {
    const text = message.trim();
    if (!text || busy) return;
    const next = [...turns, { role: "user" as const, content: text }];
    setTurns(next);
    setDraft("");
    setError(null);
    setBusy(true);
    try {
      const res = await fetch(`${apiUrl}/api/v1/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          lang: locale,
          messages: trimHistory(next),
        }),
        signal: AbortSignal.timeout(60_000),
      });
      if (res.status === 429) throw new Error(t("busy"));
      if (!res.ok) throw new Error(t("error"));
      const body = await res.json();
      const { reply, cards, slots, whatsapp } = body.data;
      setTurns([
        ...next,
        {
          role: "assistant",
          content: reply,
          extras: { cards, slots, whatsapp },
        },
      ]);
    } catch (err) {
      setError(err instanceof Error && err.message ? err.message : t("error"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div
      className={cn(
        "fixed z-40 flex flex-col gap-3",
        onBookingPage
          ? "start-4 bottom-24 items-start sm:start-6"
          : "end-4 bottom-20 items-end sm:end-6 sm:bottom-6",
      )}
    >
      {open && (
        <section
          aria-label={t("title")}
          className="flex h-[min(32rem,calc(100vh-8rem))] w-[min(22rem,calc(100vw-2rem))] flex-col overflow-hidden rounded-3xl border border-sand bg-white shadow-lg"
        >
          <header className="flex items-center justify-between bg-rose-dark px-5 py-4 text-white">
            <div>
              <h2 className="font-display text-lg font-semibold">
                {t("title")}
              </h2>
              <p className="text-xs text-white/80">{t("subtitle")}</p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label={t("close")}
              className="grid size-9 place-items-center rounded-full hover:bg-white/15"
            >
              ✕
            </button>
          </header>

          <div
            ref={listRef}
            aria-live="polite"
            className="flex-1 space-y-3 overflow-y-auto bg-cream p-4 text-sm"
          >
            <Bubble from="assistant">{t("welcome")}</Bubble>
            {turns.map((turn, index) => (
              // Turns are only ever appended, so the index is stable.
              // biome-ignore lint/suspicious/noArrayIndexKey: append-only list
              <div key={index} className="space-y-2">
                <Bubble from={turn.role}>{turn.content}</Bubble>
                {turn.extras && <ExtrasView extras={turn.extras} />}
              </div>
            ))}
            {busy && <Bubble from="assistant">{t("typing")}</Bubble>}
            {error && (
              <p role="alert" className="text-center text-xs text-rose-deep">
                {error}
              </p>
            )}
          </div>

          <div className="flex gap-2 overflow-x-auto border-t border-sand bg-white px-3 pt-3">
            {QUICK.map((key) => (
              <button
                key={key}
                type="button"
                disabled={busy}
                onClick={() => void send(t(`quick.${key}`))}
                className="shrink-0 rounded-full border border-rose-dark px-3 py-1.5 text-xs font-medium text-rose-dark transition hover:bg-blush disabled:opacity-50"
              >
                {t(`quick.${key}`)}
              </button>
            ))}
          </div>

          <form onSubmit={submit} className="flex gap-2 bg-white p-3">
            <input
              ref={inputRef}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              maxLength={1000}
              placeholder={t("placeholder")}
              aria-label={t("placeholder")}
              className="min-h-11 flex-1 rounded-full border border-sand bg-cream px-4 outline-none focus:border-rose-dark"
            />
            <button
              type="submit"
              disabled={busy || !draft.trim()}
              className="min-h-11 rounded-full bg-rose-dark px-4 text-sm font-semibold text-white transition hover:bg-rose-deep disabled:opacity-50"
            >
              {t("send")}
            </button>
          </form>
        </section>
      )}

      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-label={open ? t("close") : t("open")}
        className="grid size-12 place-items-center rounded-full bg-rose-dark text-xl sm:size-14 sm:text-2xl text-white shadow-lg transition hover:-translate-y-0.5 hover:bg-rose-deep"
      >
        {open ? "✕" : "💬"}
      </button>
    </div>
  );
}

function Bubble({
  from,
  children,
}: {
  readonly from: Turn["role"];
  readonly children: string;
}) {
  return (
    <p
      className={cn(
        "max-w-[85%] whitespace-pre-line rounded-2xl px-4 py-2.5 leading-relaxed",
        from === "user"
          ? "ms-auto rounded-ee-sm bg-rose-dark text-white"
          : "me-auto rounded-es-sm bg-white text-ink shadow-sm",
      )}
    >
      {from === "assistant" ? withLinks(children) : children}
    </p>
  );
}

/** Service cards, free-time buttons and a WhatsApp button under a reply. */
function ExtrasView({ extras }: { readonly extras: Extras }) {
  const t = useTranslations("chat");
  const tServices = useTranslations("services");
  const locale = useLocale() as Locale; // the layout allows only known locales
  const { cards, slots, whatsapp } = extras;

  return (
    <div className="me-auto max-w-[85%] space-y-2">
      {slots && (
        <ul className="flex flex-wrap gap-2" aria-label={slots.serviceName}>
          {slots.starts.map((start) => (
            <li key={start}>
              <Link
                href={`/book?service=${slots.serviceId}&start=${encodeURIComponent(start)}`}
                aria-label={`${t("bookAt")} ${formatTime(start, locale)}`}
                className="block rounded-full border-2 border-rose-dark bg-white px-3 py-1.5 text-xs font-semibold text-rose-dark transition hover:bg-rose-dark hover:text-white"
              >
                <bdi dir="ltr">{formatTime(start, locale)}</bdi>
              </Link>
            </li>
          ))}
        </ul>
      )}
      {cards && cards.length > 0 && (
        <ul className="space-y-2">
          {cards.map((card) => (
            <li
              key={card.id}
              className="flex items-center justify-between gap-3 rounded-2xl bg-white p-3 shadow-sm"
            >
              <span className="min-w-0">
                <span className="block font-semibold">
                  <bdi>{card.name}</bdi>
                </span>
                <span className="block text-xs text-ink-soft">
                  <bdi className="font-semibold text-rose-dark">
                    {formatPrice(card.price, locale)}
                  </bdi>
                  {card.originalPrice != null && (
                    <s className="ms-1">
                      <bdi>{formatPrice(card.originalPrice, locale)}</bdi>
                    </s>
                  )}
                  {" · "}
                  {tServices("minutes", { count: card.minutes })}
                </span>
              </span>
              <Link
                href={`/book?service=${card.id}`}
                aria-label={`${t("book")}: ${card.name}`}
                className="shrink-0 rounded-full bg-rose-dark px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-rose-deep"
              >
                {t("book")}
              </Link>
            </li>
          ))}
        </ul>
      )}
      {whatsapp && (
        <a
          href={whatsapp}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 rounded-full bg-[#1f8f4e] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#17703c]"
        >
          <span aria-hidden="true">✆</span>
          {t("whatsapp")}
        </a>
      )}
    </div>
  );
}

// The booking page (with an optional chosen service) and web addresses.
const LINK = /(\/book(?:\?service=[\w-]+)?|https?:\/\/[^\s]+)/g;

/** Makes the booking page and web addresses in a reply clickable. */
function withLinks(text: string) {
  return text.split(LINK).map((part, index) => {
    const className = "font-semibold text-rose-deep underline";
    if (part.startsWith("/book"))
      return (
        // biome-ignore lint/suspicious/noArrayIndexKey: parts never reorder
        <Link key={index} href={part} className={className}>
          {part.includes("?") ? part.split("?")[0] : part}
        </Link>
      );
    if (/^https?:\/\//.test(part))
      return (
        <a
          // biome-ignore lint/suspicious/noArrayIndexKey: parts never reorder
          key={index}
          href={part}
          target="_blank"
          rel="noopener noreferrer"
          className={`${className} break-all`}
        >
          {part}
        </a>
      );
    return part;
  });
}

/** Sends the latest turns, starting with a visitor message as the API needs. */
function trimHistory(turns: readonly Turn[]): Turn[] {
  const recent = turns.slice(-MAX_HISTORY);
  const start = recent.findIndex((turn) => turn.role === "user");
  return recent.slice(start);
}
