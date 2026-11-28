import { useFormikContext } from "formik";
import { LocalizedField } from "@/components/form/localized-field";
import { INPUT, OUTLINE, QUIET } from "@/components/ui/kit";
import { ImagePicker } from "@/features/media/image-picker";
import {
  type PageDraft,
  type SectionDraft,
  type SectionType,
  USES,
} from "./page-model";

const AUTOMATIC: Partial<Record<SectionType, string>> = {
  services: "The cards come from your services.",
  team: "The cards come from your team.",
  gallery: "The pictures come from the gallery.",
  testimonials: "Hidden on the website until testimonials are published.",
  faq: "The questions come from your FAQ list.",
  hours: "The hours come from your salon settings.",
};

const uses = (list: readonly SectionType[], type: SectionType) =>
  list.includes(type);

interface SectionFieldsProps {
  readonly index: number;
  readonly section: SectionDraft;
}

/** The inputs of one section, limited to what the website shows. */
export function SectionFields({ index, section }: SectionFieldsProps) {
  const { setFieldValue } = useFormikContext<PageDraft>();
  const path = `sections.${index}`;
  const { type, items } = section;

  return (
    <div className="grid gap-4">
      {AUTOMATIC[type] && (
        <p className="text-sm text-ink-soft">{AUTOMATIC[type]}</p>
      )}
      {uses(USES.eyebrow, type) && (
        <LocalizedField name={`${path}.eyebrow`} label="Small heading" />
      )}
      <LocalizedField name={`${path}.title`} label="Title" />
      {uses(USES.body, type) && (
        <LocalizedField
          name={`${path}.body`}
          label="Text"
          multiline
          maxLength={5000}
        />
      )}
      {uses(USES.image, type) && (
        <ImagePicker
          value={section.image}
          onChange={(file) => setFieldValue(`${path}.image`, file)}
        />
      )}
      {uses(USES.button, type) && (
        <>
          <LocalizedField name={`${path}.buttonLabel`} label="Button text" />
          <label className="grid gap-1 text-xs text-ink-soft">
            Button link (for example /book)
            <input
              className={INPUT}
              dir="ltr"
              maxLength={500}
              value={section.buttonHref}
              onChange={(e) =>
                setFieldValue(`${path}.buttonHref`, e.target.value)
              }
            />
          </label>
        </>
      )}
      {uses(USES.items, type) && (
        <div className="grid gap-3">
          {items.map((_item, position) => (
            <fieldset
              // biome-ignore lint/suspicious/noArrayIndexKey: inputs are bound by position
              key={position}
              className="grid gap-3 rounded-2xl bg-cream p-3"
            >
              <legend className="text-sm font-semibold">
                Item {position + 1}
              </legend>
              <LocalizedField
                name={`${path}.items.${position}.title`}
                label="Item title"
              />
              <LocalizedField
                name={`${path}.items.${position}.body`}
                label="Item text"
                multiline
                maxLength={500}
              />
              <button
                type="button"
                className={`${QUIET} justify-self-start`}
                onClick={() =>
                  setFieldValue(
                    `${path}.items`,
                    items.filter((_, i) => i !== position),
                  )
                }
              >
                Remove item
              </button>
            </fieldset>
          ))}
          <button
            type="button"
            className={`${OUTLINE} justify-self-start`}
            disabled={items.length >= 12}
            onClick={() =>
              setFieldValue(`${path}.items`, [
                ...items,
                { title: { en: "", ar: "" }, body: { en: "", ar: "" } },
              ])
            }
          >
            Add item
          </button>
        </div>
      )}
    </div>
  );
}
