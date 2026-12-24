// A copy of frontend/website/src/components/ui/category-icon.tsx: keep both the same.

/** Line drawings, 24×24, drawn with the current text color. */
const ICONS = {
  // Scissors.
  hair: (
    <>
      <circle cx="6" cy="6" r="2.75" />
      <circle cx="6" cy="18" r="2.75" />
      <path d="M8.2 7.7 20 18.5M8.2 16.3 20 5.5" />
    </>
  ),
  // A colour bowl with its brush.
  color: (
    <>
      <path d="M3 12.5h14a7 7 0 0 1-14 0Z" />
      <path d="M13 9.5 20.5 3M10.5 12.5l1.2-3.7 2.9 2.4" />
    </>
  ),
  // A bottle of polish.
  nails: (
    <>
      <path d="M10 2.5h4v5h-4Z" />
      <path d="M7 12a3 3 0 0 1 3-3h4a3 3 0 0 1 3 3v7.5a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2Z" />
      <path d="M10 13v4" />
    </>
  ),
  // A gel lamp, for nails that last.
  gel: (
    <>
      <path d="M3 19.5h18M4.5 19.5a7.5 7.5 0 0 1 15 0" />
      <path d="M9 19.5a3 3 0 0 1 6 0" />
      <path d="M12 3v2.5M5.6 5.9l1.7 1.7M18.4 5.9l-1.7 1.7" />
    </>
  ),
  // A brow over a closed eye with lashes.
  eyes: (
    <>
      <path d="M5 7c2.3-1.6 4.6-2.2 7-2.2s4.7.6 7 2.2" />
      <path d="M3.5 11.5c2.3 3 5.1 4.5 8.5 4.5s6.2-1.5 8.5-4.5" />
      <path d="M12 16v3M7.6 15l-1.3 2.4M16.4 15l1.3 2.4M4.7 13.3 3 15M19.3 13.3 21 15" />
    </>
  ),
  // A relaxed face.
  face: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M7.8 10.5c.7.8 1.8.8 2.5 0M13.7 10.5c.7.8 1.8.8 2.5 0" />
      <path d="M9.5 15a3.5 3.5 0 0 0 5 0" />
    </>
  ),
  // A lipstick.
  makeup: (
    <>
      <path d="M8 14h8v6.5a1 1 0 0 1-1 1H9a1 1 0 0 1-1-1Z" />
      <path d="M9.5 14v-3h5v3" />
      <path d="M10.5 11V5.8L13.5 3v8" />
    </>
  ),
  // Stacked spa stones with a leaf.
  massage: (
    <>
      <ellipse cx="12" cy="18.5" rx="7.5" ry="2.5" />
      <ellipse cx="12" cy="13" rx="5.5" ry="2.2" />
      <ellipse cx="12" cy="8.2" rx="3.5" ry="1.8" />
      <path d="M15 5.5c0-2 1.5-3 4-3 0 2-1.5 3-4 3Z" />
    </>
  ),
  // A leaf, for smooth skin.
  wax: <path d="M5 19C5 10 11 5 19 5c0 8-5 14-14 14Zm0 0 7-7" />,
  // A sparkle.
  other: (
    <>
      <path d="M12 3c.6 4.2 2.8 6.4 7 7-4.2.6-6.4 2.8-7 7-.6-4.2-2.8-6.4-7-7 4.2-.6 6.4-2.8 7-7Z" />
      <path d="M19 15.5c.2 1.4.9 2.1 2.3 2.3-1.4.2-2.1.9-2.3 2.3-.2-1.4-.9-2.1-2.3-2.3 1.4-.2 2.1-.9 2.3-2.3Z" />
    </>
  ),
} as const;

type IconName = keyof typeof ICONS;

// First match wins, so "Hair color" is a color before it is hair, and
// "Permanent nails" is gel before it is nails.
const WORDS: readonly [IconName, readonly string[]][] = [
  ["color", ["colo", "dye", "balayage", "highlight", "صبغ", "لون", "ألوان"]],
  ["gel", ["permanent", "gel", "acryl", "extension", "دائم", "جل", "أكريليك"]],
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
      className={[
        "inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-linear-to-br from-blush to-sand text-rose-dark ring-1 ring-rose/20",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        className="size-[58%]"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {ICONS[iconFor(category)]}
      </svg>
    </span>
  );
}
