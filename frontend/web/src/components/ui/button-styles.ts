import { cn } from "@/lib/utils";

const BASE =
  "inline-flex min-h-11 items-center justify-center rounded-full px-6 text-sm font-semibold transition duration-200 ease-out active:scale-[0.98]";

const VARIANTS = {
  primary:
    "bg-rose-dark text-white shadow-sm hover:-translate-y-0.5 hover:bg-rose-deep hover:shadow-md",
  outline:
    "border-2 border-rose-dark text-rose-dark hover:-translate-y-0.5 hover:bg-blush",
  light: "bg-cream text-rose-deep hover:-translate-y-0.5 hover:bg-white",
} as const;

/** Returns the classes for a link or button that looks like a button. */
export function buttonStyles(
  variant: keyof typeof VARIANTS = "primary",
  className?: string,
): string {
  return cn(BASE, VARIANTS[variant], className);
}
