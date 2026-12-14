import { useLocale, useTranslations } from "next-intl";
import { cn } from "@/lib/utils";
import { formatPrice, type Locale } from "@/shared";

interface PriceTagProps {
  readonly price: number;
  /** The usual price while the service is on offer. */
  readonly originalPrice?: number | null;
  readonly className?: string;
}

/** The price, with the usual price crossed out and the saving when on offer. */
export function PriceTag({ price, originalPrice, className }: PriceTagProps) {
  const t = useTranslations("services");
  const locale = useLocale() as Locale; // the layout allows only known locales
  const onOffer = originalPrice != null && originalPrice > price;
  const percent = onOffer
    ? Math.round(((originalPrice - price) / originalPrice) * 100)
    : 0;

  return (
    <span
      className={cn("inline-flex flex-wrap items-baseline gap-x-2", className)}
    >
      <bdi>{formatPrice(price, locale)}</bdi>
      {onOffer && (
        <>
          <s className="text-sm font-normal text-ink-soft">
            <span className="sr-only">{t("usualPrice")} </span>
            <bdi>{formatPrice(originalPrice, locale)}</bdi>
          </s>
          <span className="rounded-full bg-rose-dark px-2 py-0.5 font-sans text-xs font-semibold text-white">
            {t("save", { percent })}
          </span>
        </>
      )}
    </span>
  );
}
