import { model, Schema } from "mongoose";
import { localizedSchema } from "./common";

export const SECTION_TYPES = [
  "hero",
  "features",
  "services",
  "about",
  "team",
  "gallery",
  "testimonials",
  "faq",
  "hours",
  "cta",
  "text",
] as const;

const published = {
  isPublished: { type: Boolean, default: false },
  isDeleted: { type: Boolean, default: false },
  order: { type: Number, default: 0 },
};

const sectionSchema = new Schema(
  {
    type: { type: String, enum: SECTION_TYPES, required: true },
    visible: { type: Boolean, default: true },
    eyebrow: localizedSchema,
    title: localizedSchema,
    body: localizedSchema,
    image: String,
    buttonLabel: localizedSchema,
    buttonHref: String,
    items: [{ _id: false, title: localizedSchema, body: localizedSchema }],
  },
  { _id: false },
);

export const PageModel = model(
  "Page",
  new Schema(
    {
      slug: { type: String, required: true, unique: true },
      title: { type: localizedSchema, required: true },
      sections: [sectionSchema],
      showInNavigation: { type: Boolean, default: false },
      seoTitle: localizedSchema,
      seoDescription: localizedSchema,
      ...published,
    },
    { timestamps: true },
  ),
);

export const GalleryModel = model(
  "GalleryItem",
  new Schema(
    {
      image: { type: String, required: true },
      caption: localizedSchema,
      ...published,
    },
    { timestamps: true },
  ),
);

export const TestimonialModel = model(
  "Testimonial",
  new Schema(
    {
      author: { type: String, required: true, trim: true },
      quote: { type: localizedSchema, required: true },
      rating: { type: Number, min: 1, max: 5 },
      image: String,
      // Set when a customer wrote it from her booking link.
      booking: { type: Schema.Types.ObjectId, ref: "Booking" },
      serviceName: String,
      staffName: String,
      staff: { type: Schema.Types.ObjectId, ref: "StaffMember" },
      ...published,
    },
    { timestamps: true },
  ).index({ booking: 1 }, { unique: true, sparse: true }),
);

export const FaqModel = model(
  "Faq",
  new Schema(
    {
      question: { type: localizedSchema, required: true },
      answer: { type: localizedSchema, required: true },
      ...published,
    },
    { timestamps: true },
  ),
);

export const MediaModel = model(
  "Media",
  new Schema(
    {
      filename: { type: String, required: true, unique: true },
      originalName: { type: String, required: true },
      mimeType: { type: String, required: true },
      size: { type: Number, required: true },
      alt: localizedSchema,
    },
    { timestamps: true },
  ),
);
