import { NavLink } from "react-router";
import { PAGES } from "@/constants/pages";
import { useSession } from "@/features/auth/use-session";
import { canOpen } from "@/services/auth-api";

export function NavLinks({ onNavigate }: { readonly onNavigate?: () => void }) {
  // Each account sees only the sections its role may open.
  const { data: session } = useSession();
  return (
    <ul className="grid gap-1">
      {PAGES.filter((page) => canOpen(session, page.area)).map((page) => (
        <li key={page.path}>
          <NavLink
            to={page.path}
            end
            onClick={onNavigate}
            className={({ isActive }) =>
              `flex min-h-11 items-center rounded-xl px-4 text-sm transition-colors ${
                isActive
                  ? "bg-rose-dark font-semibold text-white"
                  : "hover:bg-sand"
              }`
            }
          >
            {page.title}
          </NavLink>
        </li>
      ))}
    </ul>
  );
}
