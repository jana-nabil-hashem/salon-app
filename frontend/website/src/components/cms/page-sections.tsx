import type { SectionData } from "@/services/content";
import type { Section } from "@/shared/content";
import { HeroSection } from "./hero-section";
import {
  FaqSection,
  GallerySection,
  HoursSection,
  TestimonialsSection,
} from "./info-sections";
import { ServicesSection, TeamSection } from "./salon-sections";
import { CtaSection, FeaturesSection, StorySection } from "./text-sections";

/** Shows one section. Lists with nothing to show are hidden completely. */
function renderSection(section: Section, data: SectionData, first: boolean) {
  const list = <T,>(
    items: readonly T[],
    View: (props: { section: Section; items: readonly T[] }) => React.ReactNode,
  ) => (items.length ? <View section={section} items={items} /> : null);

  switch (section.type) {
    case "hero":
      return <HeroSection section={section} highlights={data.highlights} />;
    case "features":
      return <FeaturesSection section={section} first={first} />;
    case "about":
    case "text":
      return <StorySection section={section} first={first} />;
    case "cta":
      return <CtaSection section={section} />;
    case "services":
      return list(data.services, ServicesSection);
    case "team":
      return list(data.team, TeamSection);
    case "gallery":
      return list(data.gallery, GallerySection);
    case "testimonials":
      return list(data.testimonials, TestimonialsSection);
    case "faq":
      return list(data.faqs, FaqSection);
    case "hours":
      return list(data.openingHours, HoursSection);
    default:
      return null;
  }
}

interface PageSectionsProps {
  readonly sections: readonly Section[];
  readonly data: SectionData;
}

export function PageSections({ sections, data }: PageSectionsProps) {
  return sections.map((section, index) => (
    // biome-ignore lint/suspicious/noArrayIndexKey: server-rendered, fixed order
    <div key={index}>{renderSection(section, data, index === 0)}</div>
  ));
}
