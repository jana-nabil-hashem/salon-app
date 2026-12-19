import { cn } from "@/lib/utils";

/** Line drawings, 24×24, drawn with the current text color. */
const ICONS = {
  hair: (
    <>
      <circle cx="6" cy="6" r="3" />
      <circle cx="6" cy="18" r="3" />
      <path d="M8.1 8.1 12 12m8-8L8.1 15.9M14.8 14.8 20 20" />
    </>
  ),
  color: <path d="M12 3c-3 4-6 7.2-6 11a6 6 0 0 0 12 0c0-3.8-3-7-6-11Z" />,
  nails: (
    <>
      <rect x="7" y="11" width="10" height="10" rx="2" />
      <path d="M10 11V4.5a1.5 1.5 0 0 1 1.5-1.5h1A1.5 1.5 0 0 1 14 4.5V11" />
    </>
  ),
  eyes: (
    <>
      <path d="M2.5 13S6 8 12 8s9.5 5 9.5 5-3.5 5-9.5 5-9.5-5-9.5-5Z" />
      <circle cx="12" cy="13" r="2.5" />
      <path d="M12 8V5M7 9 5.5 6.5M17 9l1.5-2.5" />
    </>
  ),
  face: (
    <path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8ZM19 15l.7 2 2 .7-2 .7-.7 2-.7-2-2-.7 2-.7Z" />
  ),
  makeup: (
    <path d="M2.5 12c2-3 5-4.5 6.5-4.5 1 0 2 1 3 1s2-1 3-1c1.5 0 4.5 1.5 6.5 4.5-2 3-5 5-9.5 5s-7.5-2-9.5-5Zm0 0h19" />
  ),
  massage: (
    <>
      <path d="M12 20c-4 0-8-2-9-6 3 0 6 1 9 4 3-3 6-4 9-4-1 4-5 6-9 6Z" />
      <path d="M12 18c-2-2-3-4.8-3-7.5C9 8 10.5 6 12 4c1.5 2 3 4 3 6.5 0 2.7-1 5.5-3 7.5Z" />
    </>
  ),
  wax: <path d="M5 19C5 10 11 5 19 5c0 8-5 14-14 14Zm0 0 7-7" />,
  other: <path d="M12 4v16M4 12h16M6.3 6.3l11.4 11.4M17.7 6.3 6.3 17.7" />,
} as const;

type IconName = keyof typeof ICONS;

// First match wins, so "Hair color" is a color before it is hair.
const WORDS: readonly [IconName, readonly string[]][] = [
  ["color", ["colo", "dye", "balayage", "highlight", "صبغ", "لون", "ألوان"]],
  [
    "nails",
    ["nail", "mani", "pedi", "polish", "أظافر", "اظافر", "مانيكير", "باديكير"],
  ],
  ["eyes", ["brow", "lash", "حواجب", "رموش"]],
  ["makeup", ["makeup", "make-up", "مكياج", "ميك"]],
  ["face", ["facial", "face", "skin", "بشرة", "وجه"]],
  ["massage", ["massage", "spa", "مساج", "تدليك"]],
  ["wax", ["wax", "شمع", "إزالة الشعر"]],
  ["hair", ["hair", "cut", "blow", "شعر", "قص", "سشوار"]],
];

/** Picks a drawing from the words in a category name, in English or Arabic. */
export function iconFor(category: string | null | undefined): IconName {
  const name = (category ?? "").toLowerCase();
  return (
    WORDS.find(([, words]) => words.some((w) => name.includes(w)))?.[0] ??
    "other"
  );
}

/** A small round icon that shows what kind of service a category is. */
export function CategoryIcon({
  category,
  className,
}: {
  readonly category: string | null | undefined;
  readonly className?: string;
}) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-blush text-rose-dark",
        className,
      )}
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        className="size-[60%]"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {ICONS[iconFor(category)]}
      </svg>
    </span>
  );
}
