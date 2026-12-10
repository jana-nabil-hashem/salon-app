import type { SectionData } from "@/services/content";
import type { Faq, GalleryImage, Section, Testimonial } from "@/shared/content";
import { Block } from "./block";
import { CmsImage } from "./cms-image";
import { HoursWeek } from "./hours-week";

interface ListProps<T> {
  readonly section: Section;
  readonly items: readonly T[];
}

export function GallerySection({ section, items }: ListProps<GalleryImage>) {
  return (
    <Block section={section} id="gallery">
      <ul className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {items.map((item) => (
          <li
            key={item.id}
            className="group relative aspect-square overflow-hidden rounded-3xl"
          >
            <CmsImage
              file={item.image}
              alt={item.caption ?? ""}
              sizes="(min-width: 768px) 280px, 50vw"
              className="transition-transform duration-400 ease-out group-hover:scale-105"
            />
          </li>
        ))}
      </ul>
    </Block>
  );
}

export function TestimonialsSection(props: ListProps<Testimonial>) {
  return (
    <Block section={props.section} id="testimonials" tinted>
      <ul className="grid gap-4 md:grid-cols-3">
        {props.items.map((item) => (
          <li key={item.id} className="rounded-3xl bg-white p-6 shadow-sm">
            <figure>
              <blockquote className="font-display text-lg">
                {item.quote}
              </blockquote>
              <figcaption className="mt-3 text-sm text-ink-soft">
                <bdi>{item.author}</bdi>
              </figcaption>
            </figure>
          </li>
        ))}
      </ul>
    </Block>
  );
}

export function FaqSection({ section, items }: ListProps<Faq>) {
  return (
    <Block section={section} id="faq" tinted>
      <div className="grid max-w-3xl gap-3">
        {items.map((faq) => (
          // Native disclosure: works with a keyboard and without JavaScript.
          <details key={faq.id} className="rounded-2xl bg-white p-4 shadow-sm">
            <summary className="flex min-h-11 cursor-pointer items-center font-semibold">
              {faq.question}
            </summary>
            <p className="animate-rise mt-2 text-ink-soft">{faq.answer}</p>
          </details>
        ))}
      </div>
    </Block>
  );
}

export function HoursSection({
  section,
  items,
}: ListProps<SectionData["openingHours"][number]>) {
  return (
    <Block section={section} id="hours">
      <HoursWeek items={items} />
    </Block>
  );
}
