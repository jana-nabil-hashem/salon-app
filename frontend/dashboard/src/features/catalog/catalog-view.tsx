import { type ReactNode, useEffect } from "react";
import { useCatalog } from "@/services/use-catalog";
import type { Catalog } from "@/shared";

interface CatalogViewProps<T> {
  readonly title: string;
  readonly select: (catalog: Catalog) => readonly T[];
  readonly children: (items: readonly T[]) => ReactNode;
}

/** Page frame handling the loading, error and empty states of catalog lists. */
export function CatalogView<T>({
  title,
  select,
  children,
}: CatalogViewProps<T>) {
  const query = useCatalog();

  useEffect(() => {
    document.title = `${title} | Salon Jana Dashboard`;
  }, [title]);

  const items = query.data ? select(query.data) : [];

  return (
    <div className="animate-rise">
      <h1 className="text-2xl font-semibold md:text-3xl">{title}</h1>
      <p className="mt-1 text-sm text-ink-soft">
        Read-only for now. Editing for this page comes next.
      </p>
      <div className="mt-6">
        {query.isPending ? (
          <output className="block animate-pulse rounded-3xl bg-sand p-8">
            Loading…
          </output>
        ) : query.isError && !query.data ? (
          <div role="alert" className="rounded-3xl bg-blush p-6">
            <p className="font-semibold">
              Could not load data from the backend.
            </p>
            <p className="mt-1 text-sm">
              Check that it is running: npm run dev in the backend folder.
            </p>
            <button
              type="button"
              onClick={() => query.refetch()}
              disabled={query.isFetching}
              className="mt-4 min-h-11 rounded-full bg-rose-dark px-6 text-sm font-semibold text-white disabled:opacity-60"
            >
              Try again
            </button>
          </div>
        ) : items.length === 0 ? (
          <p className="rounded-3xl bg-white p-8 text-center text-ink-soft">
            Nothing here yet.
          </p>
        ) : (
          children(items)
        )}
      </div>
    </div>
  );
}
