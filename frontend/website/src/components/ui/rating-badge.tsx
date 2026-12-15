import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";

interface RatingBadgeProps {
  readonly rating: { readonly average: number; readonly count: number } | null;
  readonly className?: string;
}

/** A stylist's stars from her reviews, such as ★ 4.9 (12); nothing when unrated. */
export function RatingBadge({ rating, className }: RatingBadgeProps) {
  const t = useTranslations("reviews");
  if (!rating) return null;
  const shown = rating.average.toFixed(1);

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 text-sm font-semibold text-ink",
        className,
      )}
    >
      <span aria-hidden="true" className="text-rose">
        ★
      </span>
      <span className="sr-only">{t("average", { rating: shown })}, </span>
      <bdi dir="ltr" aria-hidden="true">
        {shown}
      </bdi>
      <span className="font-normal text-ink-soft">
        ({t("count", { count: rating.count })})
      </span>
    </span>
  );
}
