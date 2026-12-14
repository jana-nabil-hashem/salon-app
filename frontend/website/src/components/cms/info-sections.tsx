import { useTranslations } from "next-intl";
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

/** Read-only stars; the label gives the number to screen readers. */
function Stars({
  rating,
  label,
}: {
  readonly rating: number;
  readonly label: string;
}) {
  return (
    <span role="img" aria-label={label} className="tracking-wider text-rose">
      {"★".repeat(rating)}
      <span className="text-sand">{"★".repeat(5 - rating)}</span>
    </span>
  );
}

export function TestimonialsSection(props: ListProps<Testimonial>) {
  const t = useTranslations("reviews");
  const rated = props.items.filter((item) => item.rating);
  const average = rated.length
    ? rated.reduce((sum, item) => sum + (item.rating ?? 0), 0) / rated.length
    : 0;
  const shown = average.toFixed(1);

  return (
    <Block section={props.section} id="testimonials" tinted>
      {rated.length > 0 && (
        <p className="mb-6 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-center">
          <span className="font-display text-4xl text-rose-deep">
            <bdi dir="ltr">{shown}</bdi>
          </span>
          <Stars
            rating={Math.round(average)}
            label={t("average", { rating: shown })}
          />
          <span className="text-sm text-ink-soft">
            {t("count", { count: rated.length })}
          </span>
        </p>
      )}
      <ul className="grid gap-4 md:grid-cols-3">
        {props.items.map((item) => (
          <li key={item.id} className="rounded-3xl bg-white p-6 shadow-sm">
            <figure>
              {item.rating && (
                <Stars
                  rating={item.rating}
                  label={t("rated", { rating: item.rating })}
                />
              )}
              <blockquote className="font-display mt-2 text-lg">
                <bdi>{item.quote}</bdi>
              </blockquote>
              <figcaption className="mt-3 text-sm text-ink-soft">
                <bdi>{item.author}</bdi>
                {item.serviceName && (
                  <>
                    {" · "}
                    <bdi>{item.serviceName}</bdi>
                  </>
                )}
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
