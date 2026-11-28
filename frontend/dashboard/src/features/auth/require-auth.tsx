import type { ReactNode } from "react";
import { Navigate, useLocation } from "react-router";
import { useSession } from "./use-session";

/** Shows its content only to a signed-in admin. The API enforces the same rule. */
export function RequireAuth({ children }: { readonly children: ReactNode }) {
  const session = useSession();
  const { pathname } = useLocation();

  if (session.isPending) {
    return <output className="block p-10 text-center">Loading…</output>;
  }
  if (session.isError && !session.data) {
    return (
      <div role="alert" className="p-10 text-center">
        <p>Cannot reach the backend. Check that it is running.</p>
        <button
          type="button"
          onClick={() => session.refetch()}
          className="mt-4 min-h-11 rounded-full bg-rose-dark px-6 font-semibold text-white"
        >
          Try again
        </button>
      </div>
    );
  }
  if (!session.data) {
    return <Navigate to="/login" replace state={{ from: pathname }} />;
  }
  return children;
}
