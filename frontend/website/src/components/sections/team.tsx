import type { StaffMember } from "@salon/shared";
import { useTranslations } from "next-intl";
import { Section } from "@/components/ui/section";

export function Team({
  members,
}: {
  readonly members: readonly StaffMember[];
}) {
  const t = useTranslations("team");

  return (
    <Section id="team" title={t("title")}>
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {members.map((member) => (
          <li
            key={member.id}
            className="rounded-3xl bg-sand p-6 text-center transition duration-300 ease-out hover:-translate-y-1 hover:shadow-md"
          >
            <span
              aria-hidden="true"
              className="font-display mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-blush text-2xl text-rose-deep"
            >
              {member.name.charAt(0)}
            </span>
            <h3 className="mt-3 font-semibold">
              <bdi>{member.name}</bdi>
            </h3>
            {member.role && (
              <p className="text-sm text-ink-soft">
                <bdi>{member.role}</bdi>
              </p>
            )}
          </li>
        ))}
      </ul>
    </Section>
  );
}
