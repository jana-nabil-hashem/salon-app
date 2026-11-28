import { useTranslations } from "next-intl";
import { Section } from "@/components/ui/section";
import { OPENING_HOURS } from "@/constants/site";

export function OpeningHours() {
  const t = useTranslations("hours");

  return (
    <Section id="hours" title={t("title")}>
      <dl className="max-w-md rounded-3xl bg-white p-6 shadow-sm">
        {OPENING_HOURS.map(({ day, opens, closes }) => (
          <div
            key={day}
            className="flex justify-between gap-4 border-b border-sand py-3 last:border-0"
          >
            <dt>{t(day)}</dt>
            <dd className="text-ink-soft">
              {opens ? (
                <bdi dir="ltr">{`${opens} - ${closes}`}</bdi>
              ) : (
                t("closed")
              )}
            </dd>
          </div>
        ))}
      </dl>
    </Section>
  );
}
