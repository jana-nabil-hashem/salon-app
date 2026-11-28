import type { ReactNode } from "react";
import { useEffect } from "react";

export const BUTTON =
  "inline-flex min-h-11 items-center justify-center rounded-full px-5 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-50";
export const PRIMARY = `${BUTTON} bg-rose-dark text-white hover:bg-rose-deep`;
export const OUTLINE = `${BUTTON} border-2 border-rose-dark text-rose-dark hover:bg-blush`;
export const QUIET = `${BUTTON} bg-sand hover:bg-blush`;
export const INPUT =
  "min-h-11 w-full rounded-xl border-2 border-sand bg-white px-3 py-2 text-sm focus:border-rose-dark";
export const CARD = "rounded-3xl bg-white p-4 shadow-sm md:p-6";

/** Sets the browser tab title and shows the page heading. */
export function PageTitle({
  title,
  children,
}: {
  readonly title: string;
  readonly children?: ReactNode;
}) {
  useEffect(() => {
    document.title = `${title} | Salon Jana Dashboard`;
  }, [title]);

  return (
    <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
      <h1 className="text-2xl font-semibold md:text-3xl">{title}</h1>
      {children}
    </div>
  );
}

export function Loading() {
  return (
    <output className="block animate-pulse rounded-3xl bg-sand p-8">
      Loading…
    </output>
  );
}

export function ErrorNote({ error }: { readonly error: unknown }) {
  return (
    <p role="alert" className="rounded-2xl bg-blush p-4 text-sm">
      {error instanceof Error ? error.message : "Something went wrong."}
    </p>
  );
}
