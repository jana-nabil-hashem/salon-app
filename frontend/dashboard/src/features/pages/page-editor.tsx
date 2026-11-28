import { Form, Formik } from "formik";
import { Link, useParams } from "react-router";
import { LocalizedField } from "@/components/form/localized-field";
import {
  CARD,
  ErrorNote,
  Loading,
  PageTitle,
  QUIET,
} from "@/components/ui/kit";
import { SaveBar } from "@/components/ui/save-bar";
import { config } from "@/lib/config";
import { type PageDraft, toPayload } from "./page-model";
import { usePage, useSavePage } from "./pages-api";
import { SectionList } from "./section-list";

/** Pages the website can show today, and their address. */
const WEBSITE_PATHS: Record<string, string> = { home: "", about: "/about" };

function Editor({ page }: { readonly page: PageDraft }) {
  const save = useSavePage();
  const path = WEBSITE_PATHS[page.slug];

  return (
    <Formik
      initialValues={page}
      onSubmit={async (values, { resetForm }) => {
        // The stored page becomes the new starting point; errors stay visible.
        await save.mutateAsync(values).then(
          (stored) => resetForm({ values: stored }),
          () => {},
        );
      }}
    >
      {({ values, setFieldValue, dirty, isSubmitting }) => (
        <Form className="grid gap-4">
          <div className={`${CARD} grid gap-4`}>
            <LocalizedField name="title" label="Page title" />
            <label className="flex min-h-11 items-center gap-3 text-sm font-semibold">
              <input
                type="checkbox"
                className="h-5 w-5 accent-rose-dark"
                checked={values.isPublished}
                disabled={page.slug === "home"}
                onChange={(e) => setFieldValue("isPublished", e.target.checked)}
              />
              Published (visible to the public)
            </label>
            {path === undefined && (
              <p className="text-sm text-ink-soft">
                The website does not have an address for this page yet.
              </p>
            )}
          </div>
          <h2 className="mt-2 text-lg font-semibold">Sections</h2>
          <SectionList />
          <details className={CARD}>
            <summary className="min-h-11 cursor-pointer font-semibold">
              Search engine text
            </summary>
            <div className="mt-3 grid gap-4">
              <LocalizedField name="seoTitle" label="Search title" />
              <LocalizedField
                name="seoDescription"
                label="Search description"
                multiline
              />
            </div>
          </details>
          <SaveBar
            dirty={dirty}
            saving={isSubmitting}
            saved={save.isSuccess && !dirty}
            error={save.error}
            preview={
              path === undefined
                ? undefined
                : [
                    `${config.websiteUrl}/en${path}`,
                    `${config.websiteUrl}/ar${path}`,
                  ]
            }
            check={() => toPayload(values)}
            savedText="Saved. The website updates within about a minute (reload twice)."
          />
        </Form>
      )}
    </Formik>
  );
}

export function PageEditor() {
  const { id = "" } = useParams();
  const page = usePage(id);

  return (
    <div className="animate-rise">
      <PageTitle
        title={page.data ? `Edit: ${page.data.title.en}` : "Edit page"}
      >
        <Link to="/pages" className={QUIET}>
          All pages
        </Link>
      </PageTitle>
      {page.isPending ? (
        <Loading />
      ) : page.isError ? (
        <ErrorNote error={page.error} />
      ) : (
        <Editor key={page.data._id} page={page.data} />
      )}
    </div>
  );
}
