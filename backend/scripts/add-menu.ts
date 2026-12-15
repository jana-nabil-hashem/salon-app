/**
 * Fills the salon's service menu: categories in English and Arabic, prices
 * in USD and durations. Safe to run again: services are matched by their
 * English name, so nothing is duplicated, and existing prices are kept.
 * Each stylist is given the categories that match her role.
 *
 *   npx tsx --env-file=.env scripts/add-menu.ts
 */
import mongoose from "mongoose";
import { ServiceModel } from "../src/models/service.model";
import { StaffMemberModel } from "../src/models/staff-member.model";

interface Item {
  en: string;
  ar: string;
  price: number;
  minutes: number;
  salePrice?: number;
  featured?: boolean;
}

const MENU: { category: { en: string; ar: string }; items: Item[] }[] = [
  {
    category: { en: "Hair Styling", ar: "تصفيف الشعر" },
    items: [
      { en: "Haircut", ar: "قص الشعر", price: 20, minutes: 45 },
      { en: "Blow dry", ar: "سشوار", price: 12, minutes: 30 },
      { en: "Waves & curls", ar: "تمويج وكيرلي", price: 18, minutes: 45 },
      { en: "Hair updo", ar: "تسريحة مرفوعة", price: 35, minutes: 60 },
      {
        en: "Bridal hair",
        ar: "تسريحة عروس",
        price: 80,
        minutes: 90,
        featured: true,
      },
      { en: "Kids haircut", ar: "قص شعر أطفال", price: 10, minutes: 30 },
    ],
  },
  {
    category: { en: "Hair Color & Treatment", ar: "صبغة وعلاج الشعر" },
    items: [
      { en: "Hair color", ar: "صبغة شعر", price: 60, minutes: 120 },
      { en: "Root touch-up", ar: "صبغة جذور", price: 35, minutes: 75 },
      {
        en: "Balayage",
        ar: "بالياج",
        price: 110,
        minutes: 180,
        featured: true,
      },
      { en: "Highlights", ar: "هايلايت", price: 80, minutes: 150 },
      { en: "Hair treatment", ar: "علاج الشعر", price: 35, minutes: 60 },
      {
        en: "Keratin treatment",
        ar: "علاج الكيراتين",
        price: 120,
        minutes: 180,
      },
      { en: "Oil bath", ar: "حمام زيت", price: 25, minutes: 45, salePrice: 20 },
    ],
  },
  {
    category: { en: "Classic Nails", ar: "أظافر كلاسيك" },
    items: [
      { en: "Manicure", ar: "مانيكير", price: 15, minutes: 40 },
      { en: "Pedicure", ar: "باديكير", price: 18, minutes: 50 },
      {
        en: "Manicure & pedicure",
        ar: "مانيكير وباديكير",
        price: 30,
        minutes: 90,
        salePrice: 26,
      },
      { en: "Polish change", ar: "تغيير طلاء", price: 6, minutes: 20 },
    ],
  },
  {
    category: { en: "Permanent Nails", ar: "أظافر دائمة" },
    items: [
      {
        en: "Gel polish (hands)",
        ar: "جل لليدين",
        price: 20,
        minutes: 45,
        featured: true,
      },
      { en: "Gel polish (feet)", ar: "جل للقدمين", price: 22, minutes: 45 },
      { en: "Nail extensions", ar: "تركيب أظافر", price: 40, minutes: 90 },
      { en: "Gel removal", ar: "إزالة الجل", price: 8, minutes: 20 },
      { en: "Nail art", ar: "رسم على الأظافر", price: 10, minutes: 30 },
    ],
  },
  {
    category: { en: "Brows & Lashes", ar: "حواجب ورموش" },
    items: [
      { en: "Eyebrow shaping", ar: "تشذيب الحواجب", price: 10, minutes: 20 },
      { en: "Eyebrow tint", ar: "صبغة حواجب", price: 8, minutes: 20 },
      { en: "Brow lamination", ar: "لامينيشن الحواجب", price: 30, minutes: 45 },
      { en: "Lash lift", ar: "رفع الرموش", price: 30, minutes: 60 },
      { en: "Lash extensions", ar: "تركيب رموش", price: 45, minutes: 90 },
    ],
  },
  {
    category: { en: "Waxing", ar: "إزالة الشعر بالشمع" },
    items: [
      { en: "Full legs wax", ar: "شمع الساقين كاملة", price: 20, minutes: 45 },
      { en: "Half legs wax", ar: "شمع نصف الساقين", price: 12, minutes: 30 },
      { en: "Full arms wax", ar: "شمع اليدين كاملة", price: 14, minutes: 30 },
      { en: "Underarm wax", ar: "شمع تحت الإبط", price: 6, minutes: 15 },
      { en: "Face wax", ar: "شمع الوجه", price: 10, minutes: 20 },
      { en: "Bikini wax", ar: "شمع البكيني", price: 15, minutes: 30 },
    ],
  },
  {
    category: { en: "Facials", ar: "العناية بالبشرة" },
    items: [
      { en: "Facial", ar: "تنظيف بشرة", price: 30, minutes: 60 },
      {
        en: "Deep cleansing facial",
        ar: "تنظيف بشرة عميق",
        price: 40,
        minutes: 75,
      },
      {
        en: "Hydrafacial",
        ar: "هايدرافيشل",
        price: 60,
        minutes: 60,
        salePrice: 50,
        featured: true,
      },
    ],
  },
  {
    category: { en: "Makeup", ar: "مكياج" },
    items: [
      { en: "Makeup", ar: "مكياج سهرة", price: 40, minutes: 60 },
      { en: "Soft day makeup", ar: "مكياج ناعم", price: 30, minutes: 45 },
      { en: "Bridal makeup", ar: "مكياج عروس", price: 150, minutes: 120 },
    ],
  },
  {
    category: { en: "Massage", ar: "مساج" },
    items: [
      { en: "Relaxing massage", ar: "مساج استرخاء", price: 40, minutes: 60 },
      {
        en: "Back & shoulders massage",
        ar: "مساج الظهر والكتفين",
        price: 25,
        minutes: 30,
      },
    ],
  },
];

/** Which categories each role does (matched on words in the English role). */
const ROLE_CATEGORIES: [RegExp, string[]][] = [
  [/colou?r|hair|stylist/i, ["Hair Styling", "Hair Color & Treatment"]],
  [/nail/i, ["Classic Nails", "Permanent Nails"]],
  [/makeup|lash|brow/i, ["Makeup", "Brows & Lashes"]],
  [
    /esthetic|skin|facial|spa|massage|wax/i,
    ["Facials", "Waxing", "Brows & Lashes", "Massage"],
  ],
];

const slugOf = (name: string) =>
  name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

await mongoose.connect(process.env.MONGODB_URI ?? "", {
  serverSelectionTimeoutMS: 30_000,
});

const idsByCategory = new Map<string, mongoose.Types.ObjectId[]>();
let order = 0;
let added = 0;
for (const { category, items } of MENU) {
  const ids: mongoose.Types.ObjectId[] = [];
  for (const item of items) {
    order += 1;
    const existing = await ServiceModel.findOne({
      "name.en": item.en,
      isDeleted: false,
    });
    if (existing) {
      // Keep the owner's price; fill in the Arabic name and category.
      existing.name = { en: item.en, ar: existing.name.ar || item.ar };
      existing.category = category;
      existing.order = order;
      await existing.save();
      ids.push(existing._id);
      continue;
    }
    const created = await ServiceModel.create({
      slug: `${slugOf(item.en)}-${Math.random().toString(36).slice(2, 7)}`,
      name: { en: item.en, ar: item.ar },
      category,
      durationMinutes: item.minutes,
      price: item.price,
      ...(item.salePrice !== undefined && { salePrice: item.salePrice }),
      featured: item.featured ?? false,
      order,
      isActive: true,
    });
    ids.push(created._id);
    added += 1;
  }
  idsByCategory.set(category.en, ids);
}

const team = await StaffMemberModel.find({ isDeleted: false });
for (const member of team) {
  const categories = ROLE_CATEGORIES.filter(([pattern]) =>
    pattern.test(member.role?.en ?? ""),
  ).flatMap(([, names]) => names);
  const ids = categories.flatMap((name) => idsByCategory.get(name) ?? []);
  if (!ids.length) continue;
  await StaffMemberModel.updateOne(
    { _id: member._id },
    { $addToSet: { services: { $each: ids } } },
  );
  console.log(`${member.name.en}: ${[...new Set(categories)].join(", ")}`);
}

console.log(`Done: ${added} services added, ${order - added} updated.`);
await mongoose.disconnect();
