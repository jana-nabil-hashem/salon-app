import { useTranslations } from "next-intl";
import { Section } from "@/components/ui/section";

const STEPS = ["service", "time", "confirm"] as const;

export function BookingSteps() {
  const t = useTranslations("how");

  return (
    <Section id="how" title={t("title")}>
      <ol className="grid gap-4 md:grid-cols-3">
        {STEPS.map((step, index) => (
          <li key={step} className="rounded-3xl bg-sand p-6">
            <span
              aria-hidden="true"
              className="font-display flex h-11 w-11 items-center justify-center rounded-full bg-rose-dark text-lg text-white"
            >
              {index + 1}
            </span>
            <h3 className="mt-4 text-lg font-semibold">{t(step)}</h3>
            <p className="mt-1 text-ink-soft">{t(`${step}Text`)}</p>
          </li>
        ))}
      </ol>
    </Section>
  );
}
