import { model, Schema } from "mongoose";
import { type LocalizedText, localizedSchema } from "./common";

export const FORM_KEYS = ["booking", "contact"] as const;
export type FormKey = (typeof FORM_KEYS)[number];

export const FIELD_TYPES = [
  "text",
  "textarea",
  "phone",
  "email",
  "select",
  "checkbox",
  "date",
] as const;

export interface FormField {
  key: string;
  type: (typeof FIELD_TYPES)[number];
  label: LocalizedText;
  help?: LocalizedText;
  required: boolean;
  visible: boolean;
  options: { value: string; label: LocalizedText }[];
}

/**
 * Only the extra fields are stored. Essential fields (name, phone, email,
 * booking choices, message) are built in, so they cannot be removed.
 */
export interface FormDocument {
  key: FormKey;
  fields: FormField[];
}

const formSchema = new Schema<FormDocument>(
  {
    key: { type: String, enum: FORM_KEYS, required: true, unique: true },
    fields: [
      {
        _id: false,
        key: { type: String, required: true },
        type: { type: String, enum: FIELD_TYPES, required: true },
        label: { type: localizedSchema, required: true },
        help: localizedSchema,
        required: { type: Boolean, default: false },
        visible: { type: Boolean, default: true },
        options: [
          {
            _id: false,
            value: { type: String, required: true },
            label: { type: localizedSchema, required: true },
          },
        ],
      },
    ],
  },
  { timestamps: true },
);

export const FormModel = model("FormDefinition", formSchema);

/** An answer keeps the label used at the time it was given. */
export interface Answer {
  key: string;
  label: string;
  value: string;
}

export const answerSchema = new Schema<Answer>(
  {
    key: { type: String, required: true },
    label: { type: String, required: true },
    value: { type: String, required: true },
  },
  { _id: false },
);

export const MESSAGE_STATUSES = ["new", "read", "archived"] as const;

export const ContactMessageModel = model(
  "ContactMessage",
  new Schema(
    {
      name: { type: String, required: true },
      email: { type: String, required: true },
      phone: { type: String, required: true },
      message: { type: String, required: true },
      locale: { type: String, required: true },
      answers: [answerSchema],
      status: { type: String, enum: MESSAGE_STATUSES, default: "new" },
      isDeleted: { type: Boolean, default: false },
    },
    { timestamps: true },
  ),
);
