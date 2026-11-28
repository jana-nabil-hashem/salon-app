import { buttonStyles } from "@/components/ui/button-styles";
import { Link } from "@/i18n/navigation";
import type { Section } from "@/shared/content";

interface CmsButtonProps {
  readonly section: Section;
  readonly variant?: "primary" | "light";
}

/** The optional button of a section; site paths keep the current language. */
export function CmsButton({ section, variant = "primary" }: CmsButtonProps) {
  const { buttonLabel, buttonHref } = section;
  if (!buttonLabel || !buttonHref) return null;
  const className = buttonStyles(variant, "px-8");

  return buttonHref.startsWith("/") ? (
    <Link href={buttonHref} className={className}>
      {buttonLabel}
    </Link>
  ) : (
    <a href={buttonHref} className={className}>
      {buttonLabel}
    </a>
  );
}
