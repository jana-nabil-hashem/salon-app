import { type ReactNode, useEffect } from "react";
import { Link } from "react-router";
import type { DashboardPage } from "@/constants/pages";
import { useSession } from "@/features/auth/use-session";
import { canOpen } from "@/services/auth-api";

export function PendingPage({ page }: { readonly page: DashboardPage }) {
  useEffect(() => {
    document.title = `${page.title} | Salon Jana Dashboard`;
  }, [page.title]);

  return (
    <div className="animate-rise">
      <h1 className="text-2xl font-semibold md:text-3xl">{page.title}</h1>
      <div className="mt-6 rounded-3xl border-2 border-dashed border-sand bg-white p-6 text-center md:p-12">
        <p className="font-semibold">Not connected yet</p>
        <p className="mx-auto mt-2 max-w-md text-ink-soft">
          Planned for this page: {page.plan}
        </p>
      </div>
    </div>
  );
}

export function NotFoundState() {
  return (
    <div className="text-center">
      <h1 className="text-2xl font-semibold">Page not found</h1>
      <Link to="/" className="mt-4 inline-flex min-h-11 items-center underline">
        Back to overview
      </Link>
    </div>
  );
}

/** Shows a section only to accounts whose role may open it. */
export function AreaGuard({
  area,
  children,
}: {
  readonly area: string;
  readonly children: ReactNode;
}) {
  const { data: session } = useSession();
  if (canOpen(session, area)) return children;
  return (
    <div className="text-center">
      <h1 className="text-2xl font-semibold">No access</h1>
      <p className="mt-2 text-ink-soft">
        Your account cannot open this section.
      </p>
      <Link to="/" className="mt-4 inline-flex min-h-11 items-center underline">
        Back to overview
      </Link>
    </div>
  );
}

export function RouteError() {
  return (
    <div role="alert" className="p-8 text-center">
      <h1 className="text-2xl font-semibold">Something went wrong</h1>
      <a href="/" className="mt-4 inline-flex min-h-11 items-center underline">
        Reload the dashboard
      </a>
    </div>
  );
}
