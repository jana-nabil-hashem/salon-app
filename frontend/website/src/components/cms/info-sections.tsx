import { useLocale, useTranslations } from "next-intl";
import type { SectionData } from "@/services/content";
import type { Faq, GalleryImage, Section, Testimonial } from "@/shared/content";
import { Block } from "./block";
import { CmsImage } from "./cms-image";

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

/** Names a weekday (0 = Sunday); 1 January 2023 was a Sunday. */
const weekdayName = (day: number, locale: string) =>
  new Intl.DateTimeFormat(locale === "ar" ? "ar-LB" : "en-US", {
    weekday: "long",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(2023, 0, 1 + day)));

export function HoursSection({
  section,
  items,
}: ListProps<SectionData["openingHours"][number]>) {
  const t = useTranslations("hours");
  const locale = useLocale();

  return (
    <Block section={section} id="hours">
      <dl className="max-w-md rounded-3xl bg-white p-6 shadow-sm">
        {[1, 2, 3, 4, 5, 6, 0].map((day) => {
          const open = items.find((entry) => entry.day === day);
          return (
            <div
              key={day}
              className="flex justify-between gap-4 border-b border-sand py-3 last:border-0"
            >
              <dt>{weekdayName(day, locale)}</dt>
              <dd className="text-ink-soft">
                {open ? (
                  <bdi dir="ltr">{`${open.opens} - ${open.closes}`}</bdi>
                ) : (
                  t("closed")
                )}
              </dd>
            </div>
          );
        })}
      </dl>
    </Block>
  );
}
