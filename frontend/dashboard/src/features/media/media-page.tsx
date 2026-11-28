import { useState } from "react";
import { CARD, PageTitle } from "@/components/ui/kit";
import type { Media } from "./media-api";
import { MediaDetail } from "./media-detail";
import { MediaGrid } from "./media-grid";

export function MediaPage() {
  const [selected, setSelected] = useState<Media | null>(null);

  return (
    <div className="animate-rise">
      <PageTitle title="Images" />
      <div className="grid items-start gap-4 xl:grid-cols-[1fr_20rem]">
        <div className={CARD}>
          <MediaGrid selected={selected?.filename} onSelect={setSelected} />
        </div>
        {selected ? (
          <MediaDetail
            key={selected._id}
            media={selected}
            onDeleted={() => setSelected(null)}
          />
        ) : (
          <p className={`${CARD} text-sm text-ink-soft`}>
            Select an image to describe or delete it.
          </p>
        )}
      </div>
    </div>
  );
}
