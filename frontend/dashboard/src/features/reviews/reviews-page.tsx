import { useState } from "react";
import { z } from "zod";
import { askConfirm } from "@/components/ui/confirm";
import {
  CARD,
  ErrorNote,
  Loading,
  PageTitle,
  QUIET,
} from "@/components/ui/kit";
import { Badge, Pager } from "@/components/ui/list-kit";
import { formatDateTime } from "@/lib/format";
import {
  useAdminList,
  useRemoveRecord,
  useSaveRecord,
} from "@/services/resource";

const reviewSchema = z.object({
  _id: z.string(),
  author: z.string(),
  quote: z.object({ en: z.string(), ar: z.string().optional() }),
  rating: z.number().optional(),
  booking: z.string().optional(),
  serviceName: z.string().optional(),
  staffName: z.string().optional(),
  isPublished: z.boolean().default(false),
  createdAt: z.string().optional(),
});
type Review = z.infer<typeof reviewSchema>;

const FILTERS = [
  ["", "All"],
  ["false", "Waiting"],
  ["true", "On the website"],
] as const;

function Stars({ rating }: { readonly rating: number }) {
  return (
    <span
      role="img"
      aria-label={`${rating} out of 5 stars`}
      className="text-lg tracking-wider text-rose"
    >
      {"★".repeat(rating)}
      <span className="text-sand">{"★".repeat(5 - rating)}</span>
    </span>
  );
}

function ReviewCard({ review }: { readonly review: Review }) {
  const save = useSaveRecord("testimonials");
  const remove = useRemoveRecord("testimonials");
  const busy = save.isPending || remove.isPending;

  return (
    <li className={`${CARD} grid gap-3`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          {review.rating && <Stars rating={review.rating} />}
          <Badge tone={review.isPublished ? "good" : "neutral"}>
            {review.isPublished ? "On the website" : "Waiting for you"}
          </Badge>
          {!review.booking && <Badge tone="muted">Added by hand</Badge>}
        </div>
        {review.createdAt && (
          <span className="text-xs text-ink-soft">
            {formatDateTime(review.createdAt)}
          </span>
        )}
      </div>
      <blockquote className="font-serif text-lg">
        “{review.quote.en}”
      </blockquote>
      <p className="text-sm text-ink-soft">
        {review.author}
        {review.serviceName && ` · ${review.serviceName}`}
        {review.staffName && ` with ${review.staffName}`}
      </p>
      {(save.isError || remove.isError) && (
        <ErrorNote error={save.error ?? remove.error} />
      )}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          disabled={busy}
          onClick={() =>
            save.mutate({
              id: review._id,
              body: { isPublished: !review.isPublished },
            })
          }
          className={
            review.isPublished
              ? QUIET
              : "inline-flex min-h-10 items-center rounded-full bg-rose-dark px-5 text-sm font-semibold text-white hover:bg-rose-deep"
          }
        >
          {review.isPublished ? "Hide from website" : "Show on website"}
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={async () => {
            const ok = await askConfirm({
              title: "Delete this review for good?",
              confirmLabel: "Delete review",
              danger: true,
            });
            if (ok) remove.mutate(review._id);
          }}
          className="min-h-10 rounded-full px-4 text-sm text-rose-deep hover:bg-blush"
        >
          Delete
        </button>
      </div>
    </li>
  );
}

/** Reviews from customers (and quotes added by hand), to show or hide. */
export function ReviewsPage() {
  const [page, setPage] = useState(1);
  const [published, setPublished] = useState("");
  const list = useAdminList("testimonials", reviewSchema, {
    page: String(page),
    limit: "100",
  });
  const all = list.data?.data ?? [];
  const shown = published
    ? all.filter((r) => String(r.isPublished) === published)
    : all;
  const rated = all.filter((r) => r.rating);
  const average =
    rated.reduce((sum, r) => sum + (r.rating ?? 0), 0) / (rated.length || 1);

  return (
    <div className="animate-rise">
      <PageTitle title="Reviews" />
      <p className="-mt-4 mb-6 max-w-2xl text-sm text-ink-soft">
        When you mark a booking as Completed, the client gets an email asking
        how it went. Her review waits here until you choose to show it on the
        website.
      </p>

      <div className="mb-6 flex flex-wrap items-center gap-3">
        <fieldset className="flex rounded-lg border border-sand bg-white p-0.5">
          <legend className="sr-only">Show</legend>
          {FILTERS.map(([value, label]) => (
            <button
              key={label}
              type="button"
              aria-pressed={published === value}
              onClick={() => setPublished(value)}
              className={`rounded-md px-3 py-1.5 text-sm transition ${published === value ? "bg-rose-dark font-semibold text-white" : "hover:bg-cream"}`}
            >
              {label}
            </button>
          ))}
        </fieldset>
        {rated.length > 0 && (
          <p className="text-sm text-ink-soft">
            Average on this page:{" "}
            <strong className="text-ink">{average.toFixed(1)} / 5</strong> from{" "}
            {rated.length} rated
          </p>
        )}
      </div>

      {list.isPending ? (
        <Loading />
      ) : list.isError ? (
        <ErrorNote error={list.error} />
      ) : shown.length === 0 ? (
        <p className={CARD}>No reviews here yet.</p>
      ) : (
        <ul className="grid gap-3 lg:grid-cols-2">
          {shown.map((review) => (
            <ReviewCard key={review._id} review={review} />
          ))}
        </ul>
      )}
      {list.data && (
        <Pager
          page={page}
          totalPages={list.data.meta.totalPages}
          onChange={setPage}
        />
      )}
    </div>
  );
}
