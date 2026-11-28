import { Link } from "react-router";
import { CARD, ErrorNote, Loading, PageTitle } from "@/components/ui/kit";
import { usePageList } from "./pages-api";

export function PagesList() {
  const pages = usePageList();

  return (
    <div className="animate-rise">
      <PageTitle title="Website pages" />
      {pages.isPending ? (
        <Loading />
      ) : pages.isError ? (
        <ErrorNote error={pages.error} />
      ) : pages.data.length === 0 ? (
        <p className={CARD}>No pages yet. Run the database seed.</p>
      ) : (
        <ul className="grid gap-3">
          {pages.data.map((page) => (
            <li key={page._id}>
              <Link
                to={`/pages/${page._id}`}
                className={`${CARD} flex min-h-11 items-center justify-between gap-3 transition hover:shadow-md`}
              >
                <span>
                  <span className="block font-semibold">
                    {page.slug === "home" ? "Homepage" : page.title.en}
                  </span>
                  <span className="text-sm text-ink-soft">
                    {page.sections.length} sections
                  </span>
                </span>
                <span className="rounded-full bg-sand px-3 py-1 text-xs">
                  {page.isPublished ? "Published" : "Draft"}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
