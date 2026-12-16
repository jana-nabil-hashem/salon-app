import { useRef } from "react";
import { Link, Outlet } from "react-router";
import { Icon } from "@/components/ui/icons";
import { AccountMenu } from "@/features/auth/account-menu";
import { useSession } from "@/features/auth/use-session";
import { imageUrl } from "@/features/media/media-api";
import { useBrand } from "@/features/salon/use-brand";
import { formatDay, salonToday } from "@/lib/format";
import { canOpen } from "@/services/auth-api";
import { NavLinks } from "./nav-links";

function Brand() {
  const { name, logo } = useBrand();
  return (
    <Link to="/" className="flex items-center gap-2.5 px-1">
      <img
        src={logo ? imageUrl(logo) : "/favicon.svg"}
        alt=""
        className="size-8 rounded-lg object-contain"
      />
      <span className="leading-tight">
        <span className="block font-semibold text-ink">{name}</span>
        <span className="block text-xs text-ink-soft">Dashboard</span>
      </span>
    </Link>
  );
}

function Sidebar({ onNavigate }: { readonly onNavigate?: () => void }) {
  return (
    <div className="flex h-full flex-col gap-6">
      <Brand />
      <nav aria-label="Dashboard" className="flex-1 overflow-y-auto">
        <NavLinks onNavigate={onNavigate} />
      </nav>
      <AccountMenu />
    </div>
  );
}

export function AppLayout() {
  // A native modal dialog handles focus trapping and the Escape key.
  const menu = useRef<HTMLDialogElement>(null);
  const closeMenu = () => menu.current?.close();
  const { data: session } = useSession();
  const canBook = canOpen(session, "bookings");
  const today = formatDay(salonToday(), "dddd, D MMMM YYYY");

  return (
    <div className="min-h-screen bg-cream lg:grid lg:grid-cols-[15.5rem_1fr]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:inset-s-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-white focus:px-4 focus:py-3"
      >
        Skip to main content
      </a>

      <aside className="sticky top-0 hidden h-screen border-e border-sand bg-white px-3 py-5 lg:block">
        <Sidebar />
      </aside>

      <dialog
        ref={menu}
        aria-label="Menu"
        className="m-0 h-full max-h-none w-72 max-w-[85vw] bg-white px-3 py-5 shadow-lg backdrop:bg-ink/40"
      >
        <button
          type="button"
          onClick={closeMenu}
          aria-label="Close menu"
          className="absolute end-3 top-4 grid size-10 place-items-center rounded-lg hover:bg-cream"
        >
          <Icon name="close" />
        </button>
        <Sidebar onNavigate={closeMenu} />
      </dialog>

      <div className="flex min-w-0 flex-col">
        <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-sand bg-white/90 px-4 backdrop-blur md:px-8">
          <button
            type="button"
            aria-haspopup="dialog"
            aria-label="Open menu"
            onClick={() => menu.current?.showModal()}
            className="grid size-10 place-items-center rounded-lg hover:bg-cream lg:hidden"
          >
            <Icon name="menu" />
          </button>
          <div className="lg:hidden">
            <Brand />
          </div>
          <p className="hidden text-sm text-ink-soft lg:block">{today}</p>
          {canBook && (
            <Link
              to="/bookings/new"
              className="ms-auto inline-flex min-h-10 items-center gap-2 rounded-lg bg-rose-dark px-3 text-sm font-semibold text-white transition hover:bg-rose-deep sm:px-4"
            >
              <Icon name="plus" size={18} />
              <span className="hidden sm:inline">New booking</span>
            </Link>
          )}
        </header>

        {session?.admin.role.isDemo && (
          <p className="border-b border-sand bg-blush px-4 py-2 text-center text-sm md:px-8">
            <strong>Demo:</strong> look around freely. Changes are not saved,
            and customers' details are hidden.
          </p>
        )}
        <main
          id="main-content"
          className="mx-auto w-full max-w-7xl flex-1 p-4 md:p-8"
        >
          <Outlet />
        </main>
      </div>
    </div>
  );
}
