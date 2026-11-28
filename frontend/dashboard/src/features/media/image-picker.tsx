import { useRef, useState } from "react";
import { OUTLINE, QUIET } from "@/components/ui/kit";
import { imageUrl } from "./media-api";
import { MediaGrid } from "./media-grid";

interface ImagePickerProps {
  /** Stored file name, or "" for no image. */
  readonly value: string;
  readonly onChange: (filename: string) => void;
}

/** Chooses an image from the library (or uploads one) in a dialog. */
export function ImagePicker({ value, onChange }: ImagePickerProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  // The library loads only once the dialog is opened.
  const [open, setOpen] = useState(false);
  const close = () => dialog.current?.close();

  return (
    <fieldset className="grid gap-2">
      <legend className="text-sm font-semibold">Image</legend>
      {value ? (
        <img
          src={imageUrl(value)}
          alt="Chosen for this section"
          className="h-36 w-full max-w-xs rounded-2xl object-cover"
        />
      ) : (
        <p className="text-sm text-ink-soft">No image.</p>
      )}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          className={OUTLINE}
          onClick={() => {
            setOpen(true);
            dialog.current?.showModal();
          }}
        >
          {value ? "Change image" : "Choose image"}
        </button>
        {value && (
          <button type="button" className={QUIET} onClick={() => onChange("")}>
            Remove image
          </button>
        )}
      </div>
      <dialog
        ref={dialog}
        aria-label="Choose an image"
        onClose={() => setOpen(false)}
        className="m-auto max-h-[90vh] w-[min(56rem,95vw)] rounded-3xl bg-white p-4 shadow-lg backdrop:bg-ink/50 md:p-6"
      >
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="text-lg font-semibold">Choose an image</h2>
          <button type="button" className={QUIET} onClick={close}>
            Close
          </button>
        </div>
        {open && (
          <MediaGrid
            selected={value}
            onSelect={(media) => {
              onChange(media.filename);
              close();
            }}
          />
        )}
      </dialog>
    </fieldset>
  );
}
