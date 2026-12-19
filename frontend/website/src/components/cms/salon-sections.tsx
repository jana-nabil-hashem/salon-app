import { useTranslations } from "next-intl";
import { buttonStyles } from "@/components/ui/button-styles";
import { CategoryIcon } from "@/components/ui/category-icon";
import { PriceTag } from "@/components/ui/price-tag";
import { RatingBadge } from "@/components/ui/rating-badge";
import { Link } from "@/i18n/navigation";
import type { Section, ServiceCard, TeamCard } from "@/shared/content";
import { Block } from "./block";
import { CmsImage } from "./cms-image";

/** One service from each category first, so the home page shows the range. */
function varietyFirst<T extends { category?: string | null }>(
  items: readonly T[],
): T[] {
  const seen = new Set<string>();
  const first: T[] = [];
  const rest: T[] = [];
  for (const item of items) {
    const key = item.category ?? "";
    (seen.has(key) ? rest : first).push(item);
    seen.add(key);
  }
  return [...first, ...rest];
}

const HOME_LIMIT = 6;

interface ListProps<T> {
  readonly section: Section;
  readonly items: readonly T[];
}

export function ServicesSection({ section, items }: ListProps<ServiceCard>) {
  const t = useTranslations();
  // The home page shows a few; the booking page lists them all by category.
  const shown = varietyFirst(items).slice(0, HOME_LIMIT);

  return (
    <Block section={section} id="services">
      <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {shown.map((service) => (
          <li
            key={service.id}
            className="flex flex-col rounded-3xl bg-white p-6 shadow-sm transition duration-300 ease-out hover:-translate-y-1 hover:shadow-lg"
          >
            {service.category && (
              <p className="flex items-center gap-2 text-xs font-semibold tracking-wide text-ink-soft uppercase">
                <CategoryIcon category={service.category} className="size-9" />
                <bdi>{service.category}</bdi>
              </p>
            )}
            <div className="flex flex-1 flex-col pt-3">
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
