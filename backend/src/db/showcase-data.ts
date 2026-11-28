/** Starter content. Everything here is editable in the CMS. */
export const t = (en: string, ar: string) => ({ en, ar });

/** Image file (without .jpg) to its description for screen readers. */
export const IMAGE_ALT = {
  "salon-chairs": t(
    "Salon styling chairs and a large mirror",
    "كراسي صالون ومرآة كبيرة",
  ),
  "salon-interior": t(
    "Bright salon interior with styling stations",
    "صالون مضيء مع محطات تصفيف",
  ),
  "spa-details": t(
    "Folded towel, candle and pink tulips",
    "منشفة وشمعة وزهور توليب وردية",
  ),
  "hair-waves": t("Long wavy hair seen from behind", "شعر طويل متموج من الخلف"),
  "hair-blowdry": t(
    "Hair being blow dried with a round brush",
    "تجفيف الشعر بالفرشاة المستديرة",
  ),
  "hair-styling": t("A stylist drying a client's hair", "مصففة تجفف شعر زبونة"),
  "hair-wash": t("Hair being washed at a salon basin", "غسل الشعر في الصالون"),
  "nails-dark": t("Dark polished nails", "أظافر بطلاء داكن"),
  "nails-natural": t(
    "Hands with natural nail polish",
    "يدان بطلاء أظافر طبيعي",
  ),
  "face-mask": t("A facial mask being applied", "وضع قناع للوجه"),
  "face-care": t("A relaxing facial treatment", "جلسة عناية مريحة بالوجه"),
  makeup: t("Makeup being applied", "وضع المكياج"),
} as const;

export type SeedImage = keyof typeof IMAGE_ALT;

/** Keyed by the service's ID in the imported data. */
export const SERVICE_CONTENT: Record<
  number,
  { image: SeedImage; description: { en: string; ar: string } }
> = {
  1: {
    image: "hair-styling",
    description: t(
      "A cut shaped around your hair and your style.",
      "قصّة تناسب شعرك وأسلوبك.",
    ),
  },
  2: {
    image: "hair-waves",
    description: t(
      "Colour chosen with your stylist to suit you.",
      "لون تختارينه مع مصففتك ليناسبك.",
    ),
  },
  3: {
    image: "nails-natural",
    description: t(
      "Care, shaping and polish for your hands.",
      "عناية وترتيب وطلاء لأظافر يديك.",
    ),
  },
  4: {
    image: "hair-blowdry",
    description: t(
      "A smooth, styled finish with a blow dry.",
      "تصفيف وتجفيف بلمسة ناعمة.",
    ),
  },
  5: {
    image: "nails-dark",
    description: t(
      "Care and polish for your feet and nails.",
      "عناية وطلاء للقدمين والأظافر.",
    ),
  },
  6: {
    image: "hair-wash",
    description: t("A care treatment for your hair.", "جلسة عناية بشعرك."),
  },
  7: {
    image: "makeup",
    description: t(
      "Brows shaped to suit your face.",
      "تحديد الحواجب بما يناسب وجهك.",
    ),
  },
  8: {
    image: "face-mask",
    description: t(
      "A relaxing skin care session for your face.",
      "جلسة مريحة للعناية ببشرة وجهك.",
    ),
  },
  9: {
    image: "makeup",
    description: t(
      "Makeup for your day or occasion.",
      "مكياج ليومك أو مناسبتك.",
    ),
  },
};

export const GALLERY: {
  image: SeedImage;
  caption: { en: string; ar: string };
}[] = [
  { image: "hair-waves", caption: t("Hair inspiration", "إلهام للشعر") },
  { image: "nails-natural", caption: t("Natural nails", "أظافر طبيعية") },
  { image: "face-care", caption: t("Skin care", "العناية بالبشرة") },
  { image: "hair-blowdry", caption: t("Blow dry", "تجفيف الشعر") },
  { image: "nails-dark", caption: t("Nail colour", "ألوان الأظافر") },
  { image: "salon-interior", caption: t("Salon mood", "أجواء الصالون") },
  { image: "makeup", caption: t("Makeup", "مكياج") },
  { image: "spa-details", caption: t("A calm moment", "لحظة هدوء") },
];

// Only statements the booking system really supports.
export const FAQS = [
  {
    question: t("How do I book?", "كيف أحجز؟"),
    answer: t(
      "Choose a service, a stylist, then a day and time, and enter your details.",
      "اختاري الخدمة ثم المصففة ثم اليوم والوقت، وأدخلي بياناتك.",
    ),
  },
  {
    question: t("Do I need an account?", "هل أحتاج إلى حساب؟"),
    answer: t(
      "No. You only need your name, phone number and email address.",
      "لا. تحتاجين فقط إلى اسمك ورقم هاتفك وبريدك الإلكتروني.",
    ),
  },
  {
    question: t("Can I choose my stylist?", "هل يمكنني اختيار المصففة؟"),
    answer: t(
      "Yes. After choosing a service you will see the stylists who offer it.",
      "نعم. بعد اختيار الخدمة تظهر لك المصففات اللواتي يقدمنها.",
    ),
  },
  {
    question: t("Which times can I choose?", "ما الأوقات المتاحة؟"),
    answer: t(
      "The booking page shows only the times that are still free.",
      "تعرض صفحة الحجز الأوقات المتاحة فقط.",
    ),
  },
];

const FEATURES = {
  type: "features",
  title: t("Booking made simple", "الحجز بكل سهولة"),
  items: [
    {
      title: t("Choose your stylist", "اختاري مصففتك"),
      body: t(
        "See who offers the service you want.",
        "تعرّفي على من يقدّم الخدمة التي تريدينها.",
      ),
    },
    {
      title: t("See free times", "شاهدي الأوقات المتاحة"),
      body: t(
        "Pick a day and time that suit you.",
        "اختاري اليوم والوقت المناسبين لك.",
      ),
    },
    {
      title: t("Confirmation by email", "تأكيد عبر البريد"),
      body: t("Your booking details are sent to you.", "تصلك تفاصيل حجزك."),
    },
  ],
};

const ABOUT = {
  type: "about",
  eyebrow: t("Welcome", "أهلاً بك"),
  title: t("About us", "من نحن"),
  body: t(
    "A calm, welcoming space for hair, nails and skin care in Tripoli. Pick your service, choose your stylist and book a time that suits you.",
    "مساحة هادئة ومريحة للعناية بالشعر والأظافر والبشرة في طرابلس. اختاري الخدمة والمصففة واحجزي الوقت الذي يناسبك.",
  ),
  image: "salon-interior" as SeedImage,
};

const BOOK = { buttonLabel: t("Book now", "احجزي الآن"), buttonHref: "/book" };

/** Section images are names here and become uploaded file names when seeded. */
export const HOME_SECTIONS = [
  {
    type: "hero",
    eyebrow: t("Hair, nails and beauty", "الشعر والأظافر والتجميل"),
    title: t("Time for yourself, beautifully spent", "وقت لنفسك، بكل جمال"),
    body: t(
      "A calm, welcoming space for hair, nails and skin care in Tripoli.",
      "مساحة هادئة ومريحة للعناية بالشعر والأظافر والبشرة في طرابلس.",
    ),
    image: "salon-chairs" as SeedImage,
    ...BOOK,
  },
  FEATURES,
  {
    type: "services",
    eyebrow: t("What we offer", "ماذا نقدّم"),
    title: t("Our services", "خدماتنا"),
  },
  ABOUT,
  { type: "team", title: t("Our team", "فريقنا") },
  {
    type: "gallery",
    eyebrow: t("Inspiration", "للإلهام"),
    title: t("Gallery", "معرض الصور"),
  },
  { type: "testimonials", title: t("What clients say", "آراء الزبونات") },
  { type: "faq", title: t("Common questions", "أسئلة شائعة") },
  { type: "hours", title: t("Opening hours", "أوقات العمل") },
  {
    type: "cta",
    title: t("Ready when you are", "نحن بانتظارك"),
    body: t("Choose a time that suits you.", "اختاري الوقت الذي يناسبك."),
    image: "spa-details" as SeedImage,
    ...BOOK,
  },
];

export const ABOUT_SECTIONS = [ABOUT, FEATURES];
