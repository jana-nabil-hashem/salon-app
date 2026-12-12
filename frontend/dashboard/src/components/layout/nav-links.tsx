import { NavLink } from "react-router";
import { Icon } from "@/components/ui/icons";
import { PAGES } from "@/constants/pages";
import { useSession } from "@/features/auth/use-session";
import { canOpen } from "@/services/auth-api";

/** The sidebar sections an account's role may open, under group headings. */
export function NavLinks({ onNavigate }: { readonly onNavigate?: () => void }) {
  const { data: session } = useSession();
  const pages = PAGES.filter((page) => canOpen(session, page.area));
  const groups = [...new Set(pages.map((page) => page.group))];

  return (
    <div className="grid gap-6">
      {groups.map((group) => (
        <div key={group}>
          <p className="mb-2 px-3 text-[11px] font-semibold tracking-[0.12em] text-ink-soft/80 uppercase">
            {group}
          </p>
          <ul className="grid gap-0.5">
            {pages
              .filter((page) => page.group === group)
              .map((page) => (
                <li key={page.path}>
                  <NavLink
                    to={page.path}
                    end
                    onClick={onNavigate}
                    className={({ isActive }) =>
                      `group flex min-h-10 items-center gap-3 rounded-lg px-3 text-sm transition-colors ${
                        isActive
                          ? "bg-blush font-semibold text-rose-deep"
                          : "text-ink hover:bg-cream"
                      }`
                    }
                  >
                    {({ isActive }) => (
                      <>
                        <Icon
                          name={page.icon}
                          size={18}
                          className={
                            isActive
                              ? "text-rose-dark"
                              : "text-ink-soft group-hover:text-ink"
                          }
                        />
                        {page.title}
                      </>
                    )}
                  </NavLink>
                </li>
              ))}
          </ul>
        </div>
      ))}
    </div>
  );
}
