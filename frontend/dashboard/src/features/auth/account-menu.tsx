import { Icon } from "@/components/ui/icons";
import { useLogout, useSession } from "./use-session";

/** Who is signed in, with a sign-out button; sits at the foot of the sidebar. */
export function AccountMenu() {
  const { data } = useSession();
  const signOut = useLogout();
  if (!data) return null;
  const { firstName, lastName, role } = data.admin;
  const initials = `${firstName[0] ?? ""}${lastName[0] ?? ""}`.toUpperCase();

  return (
    <div className="grid gap-2">
      <div className="flex items-center gap-3 rounded-xl bg-cream p-2.5">
        <span
          aria-hidden="true"
          className="grid size-9 shrink-0 place-items-center rounded-full bg-rose-dark text-xs font-semibold text-white"
        >
          {initials}
        </span>
        <span className="min-w-0 flex-1 leading-tight">
          <span className="block truncate text-sm font-semibold capitalize">
            {firstName} {lastName}
          </span>
          <span className="block truncate text-xs text-ink-soft">
            {role.name}
          </span>
        </span>
        <button
          type="button"
          onClick={() => signOut.mutate()}
          disabled={signOut.isPending}
          title="Sign out"
          aria-label="Sign out"
          className="grid size-9 shrink-0 place-items-center rounded-lg text-ink-soft transition hover:bg-blush hover:text-rose-deep disabled:opacity-60"
        >
          <Icon name="logout" size={18} />
        </button>
      </div>
      {signOut.isError && (
        <p role="alert" className="text-xs text-rose-deep">
          Could not sign out. Try again.
        </p>
      )}
    </div>
  );
}
