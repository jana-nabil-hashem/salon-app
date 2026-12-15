import { useTranslations } from "next-intl";
import { buttonStyles } from "@/components/ui/button-styles";
import { PriceTag } from "@/components/ui/price-tag";
import { RatingBadge } from "@/components/ui/rating-badge";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import type { Section, ServiceCard, TeamCard } from "@/shared/content";
import { Block } from "./block";
import { CmsImage } from "./cms-image";

/** Featured services first; otherwise the order set in the dashboard. */
const featuredFirst = <T extends { featured: boolean }>(items: readonly T[]) =>
  [...items].sort((a, b) => Number(b.featured) - Number(a.featured));

const HOME_LIMIT = 6;

/** Soft backgrounds in the site colors; one is picked per category. */
const ART = [
  "from-blush via-cream to-sand",
  "from-sand via-cream to-blush",
  "from-cream via-blush to-rose/40",
] as const;

/** A drawn picture for a category that has no photo yet, same size as one. */
function CategoryArt({ name }: { readonly name: string }) {
  let hash = 0;
  for (const char of name) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return (
    <div
      aria-hidden="true"
      className={cn(
        "flex h-full w-full flex-col items-center justify-center bg-linear-to-br transition-transform duration-400 ease-out group-hover:scale-105",
        ART[hash % ART.length],
      )}
    >
      <span className="font-display text-6xl text-rose-dark/80">
        {name.charAt(0)}
      </span>
      <span className="mt-2 text-xs font-semibold tracking-[0.2em] text-rose-deep/70 uppercase">
        {name}
      </span>
    </div>
  );
}

interface ListProps<T> {
  readonly section: Section;
  readonly items: readonly T[];
}

export function ServicesSection({ section, items }: ListProps<ServiceCard>) {
  const t = useTranslations();
  // A card without its own picture borrows one from its category.
  const categoryPicture = new Map<string, string>();
  for (const service of items) {
    if (
      service.image &&
      service.category &&
      !categoryPicture.has(service.category)
    )
      categoryPicture.set(service.category, service.image);
  }
  const pictureOf = (service: ServiceCard) =>
    service.image ||
    (service.category ? categoryPicture.get(service.category) : undefined);
  // The home page shows a few; the booking page lists them all by category.
  const shown = featuredFirst(items)
    .sort(
      (a, b) =>
        Number(Boolean(b.featured || b.image)) -
        Number(Boolean(a.featured || a.image)),
    )
    .slice(0, HOME_LIMIT);

  return (
    <Block section={section} id="services">
      <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {shown.map((service) => (
          <li
            key={service.id}
            className={cn(
              "group relative flex flex-col overflow-hidden rounded-3xl bg-white shadow-sm transition duration-300 ease-out hover:-translate-y-1 hover:shadow-lg",
              service.featured && "ring-2 ring-rose",
            )}
          >
            {service.featured && (
              <span className="absolute start-4 top-4 z-10 rounded-full bg-white/95 px-3 py-1 text-xs font-semibold text-rose-deep shadow-sm">
                ★ {t("services.featured")}
              </span>
            )}
            <div className="relative aspect-3/2 overflow-hidden">
              {pictureOf(service) ? (
                <CmsImage
                  file={pictureOf(service) ?? ""}
                  alt=""
                  sizes="(min-width: 1024px) 360px, (min-width: 640px) 50vw, 100vw"
                  className="transition-transform duration-400 ease-out group-hover:scale-105"
                />
              ) : (
                <CategoryArt name={service.category || service.name} />
              )}
            </div>
            <div className="flex flex-1 flex-col p-5">
              <div className="flex items-baseline justify-between gap-3">
                <h3 className="font-display text-xl">
                  <bdi>{service.name}</bdi>
                </h3>
                <PriceTag
                  price={service.price}
                  originalPrice={service.originalPrice}
                  className="shrink-0 justify-end font-semibold text-rose-dark"
                />
              </div>
              <p className="mt-1 text-sm text-ink-soft">
                {t("services.minutes", { count: service.durationMinutes })}
              </p>
              <p className="mt-2 flex-1 text-sm text-ink-soft">
                {service.description}
              </p>
              <Link
                href={`/book?service=${service.id}`}
                aria-label={`${t("common.bookNow")}: ${service.name}`}
                className={buttonStyles("outline", "mt-4")}
              >
                {t("common.bookNow")}
              </Link>
            </div>
          </li>
        ))}
      </ul>
      {items.length > shown.length && (
        <div className="mt-8 text-center">
          <Link href="/book" className={buttonStyles("primary", "px-8")}>
            {t("services.seeAll", { count: items.length })}
          </Link>
        </div>
      )}
    </Block>
  );
}

export function TeamSection({ section, items }: ListProps<TeamCard>) {
  return (
    <Block section={section} id="team" tinted>
      <ul className="grid grid-cols-2 gap-4 lg:grid-cols-3">
        {items.map((member) => (
          <li key={member.id} className="rounded-3xl bg-white p-5 text-center">
            <span className="font-display relative mx-auto flex h-20 w-20 items-center justify-center overflow-hidden rounded-full bg-blush text-3xl text-rose-deep">
              {member.image ? (
                <CmsImage file={member.image} alt="" sizes="80px" />
              ) : (
                <span aria-hidden="true">{member.name.charAt(0)}</span>
              )}
            </span>
            <h3 className="mt-3 font-semibold">
              <bdi>{member.name}</bdi>
            </h3>
            <p className="text-sm text-ink-soft">
              <bdi>{member.role}</bdi>
            </p>
            <RatingBadge
              rating={member.rating}
              className="mt-2 justify-center"
            />
          </li>
        ))}
      </ul>
    </Block>
  );
}
