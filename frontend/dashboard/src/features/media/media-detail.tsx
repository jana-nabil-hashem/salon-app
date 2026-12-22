import { useState } from "react";
import { askConfirm } from "@/components/ui/confirm";
import { CARD, ErrorNote, INPUT, OUTLINE, PRIMARY } from "@/components/ui/kit";
import { imageUrl, type Media, useDeleteMedia, useSaveAlt } from "./media-api";

interface MediaDetailProps {
  readonly media: Media;
  readonly onDeleted: () => void;
}

/** Description (used by screen readers) and deletion of one image. */
export function MediaDetail({ media, onDeleted }: MediaDetailProps) {
  const [en, setEn] = useState(media.alt?.en ?? "");
  const [ar, setAr] = useState(media.alt?.ar ?? "");
  const save = useSaveAlt();
  const remove = useDeleteMedia();

  return (
    <form
      className={`${CARD} grid gap-3`}
      onSubmit={(event) => {
        event.preventDefault();
        save.mutate({ id: media._id, en: en.trim(), ar: ar.trim() });
      }}
    >
      <img
        src={imageUrl(media.filename)}
        alt={media.alt?.en ?? ""}
        className="max-h-64 w-full rounded-2xl object-contain"
      />
      <p className="text-xs break-all text-ink-soft">
        {media.originalName} · {Math.ceil(media.size / 1024)} KB
      </p>
      <label className="text-sm font-semibold">
        Description (English)
        <input
          className={INPUT}
          value={en}
          maxLength={200}
          onChange={(e) => setEn(e.target.value)}
        />
      </label>
      <label className="text-sm font-semibold">
        Description (Arabic)
        <input
          className={INPUT}
          dir="rtl"
          lang="ar"
          value={ar}
          maxLength={200}
          onChange={(e) => setAr(e.target.value)}
        />
      </label>
      <div className="flex flex-wrap gap-2">
        <button
          type="submit"
          className={PRIMARY}
          disabled={!en.trim() || save.isPending}
        >
          Save description
        </button>
        <button
          type="button"
          className={OUTLINE}
          disabled={remove.isPending}
          onClick={async () => {
            const ok = await askConfirm({
              title: "Delete this image permanently?",
              confirmLabel: "Delete image",
              danger: true,
            });
            if (ok) remove.mutate(media._id, { onSuccess: onDeleted });
          }}
        >
          Delete image
        </button>
      </div>
      <output className="text-sm">
        {save.isSuccess && "Description saved."}
      </output>
      {(save.isError || remove.isError) && (
        <ErrorNote error={save.error ?? remove.error} />
      )}
    </form>
  );
}
