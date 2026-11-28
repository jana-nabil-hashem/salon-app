import { QUIET } from "./kit";

interface PagerProps {
  readonly page: number;
  readonly totalPages: number;
  readonly onChange: (page: number) => void;
}

export function Pager({ page, totalPages, onChange }: PagerProps) {
  if (totalPages <= 1) return null;
  return (
    <nav
      aria-label="List pages"
      className="flex items-center justify-center gap-3"
    >
      <button
        type="button"
        className={QUIET}
        disabled={page <= 1}
        onClick={() => onChange(page - 1)}
      >
        Previous
      </button>
      <span className="text-sm">
        {page} of {totalPages}
      </span>
      <button
        type="button"
        className={QUIET}
        disabled={page >= totalPages}
        onClick={() => onChange(page + 1)}
      >
        Next
      </button>
    </nav>
  );
}

export function Badge({
  children,
  tone = "neutral",
}: {
  readonly children: string;
  readonly tone?: "neutral" | "good" | "muted";
}) {
  const tones = {
    neutral: "bg-sand",
    good: "bg-green-100 text-green-900",
    muted: "bg-blush text-rose-deep",
  };
  return (
    <span
      className={`rounded-full px-3 py-1 text-xs whitespace-nowrap ${tones[tone]}`}
    >
      {children}
    </span>
  );
}
