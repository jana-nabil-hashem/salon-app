import { useTranslations } from "next-intl";
import { Section } from "@/components/ui/section";

const GROUPS = ["hair", "nails", "beauty"] as const;

// TODO: replace these groups with real services and prices from the API.
export function ServicesOverview() {
  const t = useTranslations("services");

  return (
    <Section id="services" title={t("title")}>
      <ul className="grid gap-4 sm:grid-cols-3">
        {GROUPS.map((group) => (
          <li
            key={group}
            className="rounded-3xl bg-white p-6 shadow-sm transition duration-300 ease-out hover:-translate-y-1 hover:shadow-md"
          >
            <h3 className="font-display text-2xl text-rose-dark">{t(group)}</h3>
            <p className="mt-2 text-ink-soft">{t(`${group}Text`)}</p>
          </li>
        ))}
      </ul>
    </Section>
  );
}
