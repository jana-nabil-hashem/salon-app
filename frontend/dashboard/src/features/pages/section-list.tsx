import { useFormikContext } from "formik";
import { useRef, useState } from "react";
import { askConfirm } from "@/components/ui/confirm";
import { CARD, INPUT, OUTLINE, QUIET } from "@/components/ui/kit";
import {
  newSection,
  type PageDraft,
  SECTION_LABELS,
  SECTION_TYPES,
  type SectionDraft,
  type SectionType,
} from "./page-model";
import { SectionFields } from "./section-fields";

type Keyed = { key: number; section: SectionDraft };

/** Reorder, hide, remove, add and edit the sections of a page. */
export function SectionList() {
  const { values, setFieldValue } = useFormikContext<PageDraft>();
  const sections = values.sections;
  const nextKey = useRef(sections.length);
  // Stable keys keep the right panel open after moving or removing sections.
  const [keys, setKeys] = useState(() => sections.map((_, i) => i));
  const [open, setOpen] = useState<number | null>(null);
  const [adding, setAdding] = useState<SectionType>("text");

  const change = (next: Keyed[]) => {
    setKeys(next.map((item) => item.key));
    setFieldValue(
      "sections",
      next.map((item) => item.section),
    );
  };
  const keyed: Keyed[] = sections.map((section, i) => ({
    key: keys[i] ?? i,
    section,
  }));
  const move = (from: number, step: -1 | 1) => {
    const next = [...keyed];
    const [item] = next.splice(from, 1);
    if (item) next.splice(from + step, 0, item);
    change(next);
  };

  return (
    <div className="grid gap-3">
      {keyed.map(({ key, section }, index) => {
        const name = SECTION_LABELS[section.type];
        const expanded = open === key;
        return (
          <section
            key={key}
            className={CARD}
            aria-label={`${index + 1}. ${name}`}
          >
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                aria-expanded={expanded}
                onClick={() => setOpen(expanded ? null : key)}
                className="min-h-11 min-w-0 basis-full text-start sm:flex-1 sm:basis-0"
              >
                <span className="font-semibold">
                  {index + 1}. {name}
                </span>
                <span className="block truncate text-sm text-ink-soft">
                  {section.visible ? section.title.en : "Hidden on the website"}
                </span>
              </button>
              <button
                type="button"
                className={QUIET}
                aria-label={`Move ${name} up`}
                disabled={index === 0}
                onClick={() => move(index, -1)}
              >
                ↑
              </button>
              <button
                type="button"
                className={QUIET}
                aria-label={`Move ${name} down`}
                disabled={index === sections.length - 1}
                onClick={() => move(index, 1)}
              >
                ↓
              </button>
              <button
                type="button"
                className={QUIET}
                onClick={() =>
                  setFieldValue(`sections.${index}.visible`, !section.visible)
                }
              >
                {section.visible ? "Hide" : "Show"}
              </button>
              <button
                type="button"
                className={OUTLINE}
                onClick={() => setOpen(expanded ? null : key)}
              >
                {expanded ? "Close" : "Edit"}
              </button>
            </div>
            {expanded && (
              <div className="animate-rise mt-4 grid gap-4 border-t border-sand pt-4">
                <SectionFields index={index} section={section} />
                <button
                  type="button"
                  className={`${QUIET} justify-self-end`}
                  onClick={async () => {
                    const ok = await askConfirm({
                      title: `Remove the "${name}" section?`,
                      confirmLabel: "Remove section",
                      danger: true,
                    });
                    if (ok) change(keyed.filter((item) => item.key !== key));
                  }}
                >
                  Remove section
                </button>
              </div>
            )}
          </section>
        );
      })}
      <div className={`${CARD} flex flex-col gap-3 sm:flex-row`}>
        <select
          aria-label="Type of new section"
          className={INPUT}
          value={adding}
          onChange={(e) => setAdding(e.target.value as SectionType)} // options are SectionType
        >
          {SECTION_TYPES.map((type) => (
            <option key={type} value={type}>
              {SECTION_LABELS[type]}
            </option>
          ))}
        </select>
        <button
          type="button"
          className={`${OUTLINE} shrink-0`}
          disabled={sections.length >= 30}
          onClick={() => {
            const key = nextKey.current++;
            change([...keyed, { key, section: newSection(adding) }]);
            setOpen(key);
          }}
        >
          Add section
        </button>
      </div>
    </div>
  );
}
