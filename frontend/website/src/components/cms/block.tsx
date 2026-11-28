import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import type { Section } from "@/shared/content";

interface BlockProps {
  readonly section: Section;
  readonly id: string;
  readonly children: ReactNode;
  readonly tinted?: boolean;
  /** The page's first heading is its only h1. */
  readonly first?: boolean;
}

/** Common frame of a content section: eyebrow, heading, text and content. */
export function Block({ section, id, children, tinted, first }: BlockProps) {
  const Heading = first ? "h1" : "h2";

  return (
    <section id={id} className={cn("scroll-mt-20", tinted && "bg-sand/60")}>
      <div className="reveal mx-auto w-full max-w-6xl px-4 py-14 sm:px-6 md:py-20">
        {section.eyebrow && (
          <p className="text-sm font-semibold tracking-widest text-rose-dark uppercase">
            {section.eyebrow}
          </p>
        )}
        {section.title && (
          <Heading className="font-display mt-2 text-3xl text-rose-deep md:text-4xl">
            {section.title}
          </Heading>
        )}
        {section.body && (
          <p className="mt-4 max-w-2xl whitespace-pre-line text-ink-soft">
            {section.body}
          </p>
        )}
        <div className="mt-8">{children}</div>
      </div>
    </section>
  );
}
