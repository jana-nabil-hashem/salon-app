import { pageUrl } from "@/lib/seo";
import { getSite } from "@/services/content";
import type { Locale } from "@/shared";

const DAYS = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];

interface StructuredDataProps {
  readonly locale: Locale;
  readonly name: string;
  readonly description: string;
}

/** Search-engine data matching what the page shows. */
export async function StructuredData(props: StructuredDataProps) {
  const site = await getSite(props.locale);
  const data = {
    "@context": "https://schema.org",
    "@type": "BeautySalon",
    name: site?.salonName || props.name,
    description: site?.seoDescription || props.description,
    url: pageUrl(props.locale, ""),
    inLanguage: props.locale,
    address: {
      "@type": "PostalAddress",
      addressLocality: "Tripoli",
      addressCountry: "LB",
    },
    openingHoursSpecification: site?.openingHours.map((hours) => ({
      "@type": "OpeningHoursSpecification",
      dayOfWeek: DAYS[hours.day],
      opens: hours.opens,
      closes: hours.closes,
    })),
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
