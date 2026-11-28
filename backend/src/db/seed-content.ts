import { PageModel } from "../models/content.model";
import { SettingsModel } from "../models/settings.model";

const t = (en: string, ar: string) => ({ en, ar });

// Starter text from the current website. Edit it in the CMS.
const HOME_SECTIONS = [
  {
    type: "hero",
    eyebrow: t("Hair, nails and beauty", "الشعر والأظافر والتجميل"),
    title: t("Time for yourself, beautifully spent", "وقت لنفسك، بكل جمال"),
    body: t(
      "A calm, welcoming space for hair, nails and skin care in Tripoli.",
      "مساحة هادئة ومريحة للعناية بالشعر والأظافر والبشرة في طرابلس.",
    ),
    buttonLabel: t("Book now", "احجزي الآن"),
    buttonHref: "/book",
  },
  { type: "services", title: t("Our services", "خدماتنا") },
  {
    type: "about",
    title: t("About us", "من نحن"),
    body: t(
      "A calm, welcoming space for hair, nails and skin care. Pick your service, choose your stylist and book a time that suits you.",
      "مساحة هادئة ومريحة للعناية بالشعر والأظافر والبشرة. اختاري الخدمة والمصففة واحجزي الوقت الذي يناسبك.",
    ),
  },
  { type: "team", title: t("Our team", "فريقنا") },
  { type: "gallery", title: t("Gallery", "معرض الصور") },
  { type: "testimonials", title: t("What clients say", "آراء الزبونات") },
  { type: "faq", title: t("Common questions", "أسئلة شائعة") },
  { type: "hours", title: t("Opening hours", "أوقات العمل") },
  {
    type: "cta",
    title: t("Ready when you are", "نحن بانتظارك"),
    body: t("Choose a time that suits you.", "اختاري الوقت الذي يناسبك."),
    buttonLabel: t("Book now", "احجزي الآن"),
    buttonHref: "/book",
  },
];

const PAGES = [
  {
    slug: "home",
    title: t("Home", "الرئيسية"),
    sections: HOME_SECTIONS,
    isPublished: true,
    order: 0,
  },
  {
    slug: "about",
    title: t("About us", "من نحن"),
    sections: [HOME_SECTIONS[2]],
    isPublished: true,
    showInNavigation: true,
    order: 1,
  },
  // Left as a draft: the owner must write and approve the privacy text.
  { slug: "privacy", title: t("Privacy", "الخصوصية"), sections: [], order: 2 },
];

/** Adds starter pages and salon details only where none exist yet. */
export async function seedContent(): Promise<void> {
  for (const page of PAGES) {
    await PageModel.updateOne(
      { slug: page.slug },
      { $setOnInsert: page },
      { upsert: true, setDefaultsOnInsert: true },
    );
  }
  await SettingsModel.updateOne(
    { key: "salon", salonName: null },
    {
      salonName: t("Salon Jana", "صالون جنى"),
      "contact.address": t("Tripoli, Lebanon", "طرابلس، لبنان"),
    },
  );
}
