import { useField } from "formik";
import { ImagePicker } from "./image-picker";

/** The image picker bound to a Formik field. */
export function PickerField({ name }: { readonly name: string }) {
  const [{ value }, , helpers] = useField<string>(name);
  return (
    <ImagePicker value={value} onChange={(file) => helpers.setValue(file)} />
  );
}
