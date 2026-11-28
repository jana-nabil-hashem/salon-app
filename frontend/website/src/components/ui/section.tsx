import type { ReactNode } from "react";

interface SectionProps {
  readonly id: string;
  readonly title: string;
  readonly children: ReactNode;
}

export function Section({ id, title, children }: SectionProps) {
  return (
    <section
      id={id}
      aria-labelledby={`${id}-title`}
      className="reveal mx-auto w-full max-w-6xl scroll-mt-24 px-4 py-12 sm:px-6 md:py-20"
    >
      <h2
        id={`${id}-title`}
        className="font-display text-3xl text-rose-deep md:text-4xl"
      >
        {title}
      </h2>
      <div className="mt-6 md:mt-8">{children}</div>
    </section>
  );
}
