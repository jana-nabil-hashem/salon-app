import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";

/** "Book group appointment": the way into booking for several people. */
export function GroupCard() {
  const t = useTranslations("group");

  return (
    <Link
      href="/book?group=1"
      className="mt-6 mb-8 flex items-center justify-between gap-4 rounded-2xl border-2 border-sand bg-white px-5 py-4 transition hover:border-rose"
    >
      <span>
        <span className="block font-semibold">{t("cardTitle")}</span>
        <span className="block text-sm text-ink-soft">{t("cardText")}</span>
      </span>
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        className="size-7 shrink-0 text-rose-dark"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm13 10v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8" />
      </svg>
    </Link>
  );
}
