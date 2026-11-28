import { useLogout, useSession } from "./use-session";

/** Shows who is signed in, with a sign-out button. */
export function AccountMenu() {
  const { data } = useSession();
  const signOut = useLogout();
  if (!data) return null;
  const { firstName, lastName, role } = data.admin;

  return (
    <div className="flex flex-wrap items-center justify-end gap-3 text-sm">
      <p>
        <span className="font-semibold">
          {firstName} {lastName}
        </span>
        <span className="text-ink-soft"> · {role.name}</span>
      </p>
      <button
        type="button"
        onClick={() => signOut.mutate()}
        disabled={signOut.isPending}
        className="min-h-11 rounded-full border-2 border-rose-dark px-4 font-semibold text-rose-dark hover:bg-blush disabled:opacity-60"
      >
        Sign out
      </button>
      {signOut.isError && (
        <p role="alert" className="w-full text-end text-rose-deep">
          Could not sign out. Try again.
        </p>
      )}
    </div>
  );
}
