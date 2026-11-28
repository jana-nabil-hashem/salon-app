import type { Locale } from "@salon/shared";
import { OPENING_HOURS } from "@/constants/site";
import { pageUrl } from "@/lib/seo";

interface StructuredDataProps {
  readonly locale: Locale;
  readonly name: string;
  readonly description: string;
}

export function StructuredData({
  locale,
  name,
  description,
}: StructuredDataProps) {
  const data = {
    "@context": "https://schema.org",
    "@type": "BeautySalon",
    name,
    description,
    url: pageUrl(locale, ""),
    inLanguage: locale,
    address: {
      "@type": "PostalAddress",
      addressLocality: "Tripoli",
      addressCountry: "LB",
    },
    openingHoursSpecification: OPENING_HOURS.filter((h) => h.opens).map(
      (h) => ({
        "@type": "OpeningHoursSpecification",
        dayOfWeek: h.schemaDay,
        opens: h.opens,
        closes: h.closes,
      }),
    ),
  };

  return (
    <script
      type="application/ld+json"
      // Escaping "<" stops content from closing the script tag.
      // biome-ignore lint/security/noDangerouslySetInnerHtml: JSON-LD needs raw output
      dangerouslySetInnerHTML={{
        __html: JSON.stringify(data).replace(/</g, "\\u003c"),
      }}
    />
  );
}
