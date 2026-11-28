import { useField } from "formik";
import { INPUT } from "@/components/ui/kit";

interface LocalizedFieldProps {
  /** Formik path of an { en, ar } value. */
  readonly name: string;
  readonly label: string;
  readonly multiline?: boolean;
  readonly maxLength?: number;
}

const LANGUAGES = [
  { code: "en", title: "English", dir: "ltr" },
  { code: "ar", title: "Arabic", dir: "rtl" },
] as const;

function LanguageInput({
  name,
  label,
  multiline,
  maxLength = 200,
  language,
}: LocalizedFieldProps & { readonly language: (typeof LANGUAGES)[number] }) {
  const path = `${name}.${language.code}`;
  const [field] = useField<string>(path);
  const props = {
    ...field,
    id: path,
    maxLength,
    dir: language.dir,
    lang: language.code,
    className: INPUT,
  };

  return (
    <div className="grid content-start gap-1 text-xs text-ink-soft">
      <label htmlFor={path}>
        {label} ({language.title})
      </label>
      {multiline ? <textarea rows={3} {...props} /> : <input {...props} />}
    </div>
  );
}

/** English and Arabic inputs side by side. */
export function LocalizedField(props: LocalizedFieldProps) {
  return (
    <div className="grid gap-3 md:grid-cols-2">
      {LANGUAGES.map((language) => (
        <LanguageInput key={language.code} {...props} language={language} />
      ))}
    </div>
  );
}
