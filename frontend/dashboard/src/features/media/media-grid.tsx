import { useState } from "react";
import { ErrorNote, INPUT, Loading, PRIMARY, QUIET } from "@/components/ui/kit";
import {
  ACCEPTED,
  imageUrl,
  type Media,
  useMediaList,
  useUpload,
} from "./media-api";

interface MediaGridProps {
  readonly selected: string | undefined;
  readonly onSelect: (media: Media) => void;
}

/** Upload, search and browse the image library. */
export function MediaGrid({ selected, onSelect }: MediaGridProps) {
  const [page, setPage] = useState(1);
  const [term, setTerm] = useState("");
  const list = useMediaList(page, term);
  const upload = useUpload();
  const totalPages = list.data?.meta.totalPages ?? 1;

  return (
    <div className="grid gap-4">
      <div className="flex flex-col gap-3 sm:flex-row">
        <input
          type="search"
          aria-label="Search images by file name"
          placeholder="Search by file name"
          value={term}
          onChange={(event) => {
            setTerm(event.target.value);
            setPage(1);
          }}
          className={INPUT}
        />
        <label
          className={`${PRIMARY} shrink-0 cursor-pointer focus-within:outline-2`}
        >
          {upload.isPending ? "Uploading…" : "Upload image"}
          <input
            type="file"
            accept={ACCEPTED.join(",")}
            disabled={upload.isPending}
            className="sr-only"
            onChange={async (event) => {
              const input = event.currentTarget;
              const file = input.files?.[0];
              if (!file) return;
              await upload.mutateAsync(file).then(onSelect, () => {});
              input.value = "";
              setTerm("");
              setPage(1);
            }}
          />
        </label>
      </div>
      <p className="text-xs text-ink-soft">JPG, PNG or WebP, up to 5 MB.</p>
      {upload.isError && <ErrorNote error={upload.error} />}
      {list.isPending ? (
        <Loading />
      ) : list.isError ? (
        <ErrorNote error={list.error} />
      ) : list.data.data.length === 0 ? (
        <p className="p-6 text-center text-ink-soft">No images found.</p>
      ) : (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {list.data.data.map((media) => (
            <li key={media._id}>
              <button
                type="button"
                aria-pressed={selected === media.filename}
                aria-label={media.alt?.en ?? media.originalName}
                onClick={() => onSelect(media)}
                className="block aspect-square w-full overflow-hidden rounded-2xl border-4 border-transparent bg-sand transition hover:border-blush aria-pressed:border-rose-dark"
              >
                <img
                  src={imageUrl(media.filename)}
                  alt=""
                  loading="lazy"
                  className="h-full w-full object-cover"
                />
              </button>
            </li>
          ))}
        </ul>
      )}
      {totalPages > 1 && (
        <nav
          aria-label="Image pages"
          className="flex items-center justify-center gap-3"
        >
          <button
            type="button"
            className={QUIET}
            disabled={page <= 1}
            onClick={() => setPage(page - 1)}
          >
            Previous
          </button>
          <span className="text-sm">
            {page} of {totalPages}
          </span>
          <button
            type="button"
            className={QUIET}
            disabled={page >= totalPages}
            onClick={() => setPage(page + 1)}
          >
            Next
          </button>
        </nav>
      )}
    </div>
  );
}
