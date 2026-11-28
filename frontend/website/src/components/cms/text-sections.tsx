import { cn } from "@/lib/utils";
import type { Section } from "@/shared/content";
import { Block } from "./block";
import { CmsButton } from "./cms-button";
import { CmsImage } from "./cms-image";

interface SectionProps {
  readonly section: Section;
  readonly first?: boolean;
}

/** About and free-text sections: text beside an optional picture. */
export function StorySection({ section, first }: SectionProps) {
  return (
    <Block section={section} id={section.type} first={first}>
      {section.image && (
        <div className="relative aspect-4/3 overflow-hidden rounded-3xl shadow-md md:aspect-21/9">
          <CmsImage
            file={section.image}
            alt={section.title ?? ""}
            sizes="(min-width: 1152px) 1104px, 100vw"
          />
        </div>
      )}
      <div className={cn(section.buttonLabel && "mt-6")}>
        <CmsButton section={section} />
      </div>
    </Block>
  );
}

export function FeaturesSection({ section, first }: SectionProps) {
  return (
    <Block section={section} id="features" first={first} tinted>
      <ol className="grid gap-4 md:grid-cols-3">
        {section.items.map((item, index) => (
          <li key={item.title} className="rounded-3xl bg-white p-6 shadow-sm">
            <span
              aria-hidden="true"
              className="font-display flex h-11 w-11 items-center justify-center rounded-full bg-rose-dark text-lg text-white"
            >
              {index + 1}
            </span>
            <h3 className="mt-4 text-lg font-semibold">{item.title}</h3>
            <p className="mt-1 text-ink-soft">{item.body}</p>
          </li>
        ))}
      </ol>
    </Block>
  );
}

export function CtaSection({ section }: SectionProps) {
  return (
    <section className="reveal mx-auto w-full max-w-6xl px-4 py-14 sm:px-6">
      <div className="relative isolate overflow-hidden rounded-3xl bg-rose-deep px-6 py-16 text-center text-white shadow-lg">
        {section.image && (
          <>
            <div className="absolute inset-0 -z-20">
              <CmsImage file={section.image} alt="" sizes="100vw" />
            </div>
            {/* Dark layer keeps the text readable over any picture. */}
            <div className="absolute inset-0 -z-10 bg-rose-deep/85" />
          </>
        )}
        <h2 className="font-display text-3xl md:text-4xl">{section.title}</h2>
        <p className="mt-3 text-white">{section.body}</p>
        <div className="mt-6">
          <CmsButton section={section} variant="light" />
        </div>
      </div>
    </section>
  );
}
