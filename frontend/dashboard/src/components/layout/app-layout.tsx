import { useRef } from "react";
import { Outlet } from "react-router";
import { AccountMenu } from "@/features/auth/account-menu";
import { NavLinks } from "./nav-links";

export function AppLayout() {
  // A native modal dialog handles focus trapping and the Escape key.
  const menu = useRef<HTMLDialogElement>(null);
  const closeMenu = () => menu.current?.close();

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[16rem_1fr]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:inset-s-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-white focus:px-4 focus:py-3"
      >
        Skip to main content
      </a>

      <aside className="sticky top-0 hidden h-screen border-e border-sand bg-white p-4 lg:block">
        <p className="px-4 py-3 text-lg font-semibold text-rose-deep">
          Salon Jana
        </p>
        <nav aria-label="Dashboard">
          <NavLinks />
        </nav>
      </aside>

      <div className="min-w-0">
        <header className="sticky top-0 z-10 flex items-center justify-between border-b border-sand bg-cream/95 px-4 py-2 lg:hidden">
          <p className="font-semibold text-rose-deep">Salon Jana</p>
          <button
            type="button"
            aria-haspopup="dialog"
            onClick={() => menu.current?.showModal()}
            className="min-h-11 rounded-full px-4 text-sm font-semibold hover:bg-sand"
          >
            Menu
          </button>
        </header>

        <dialog
          ref={menu}
          aria-label="Menu"
          className="animate-rise m-0 h-full max-h-none w-72 max-w-[85vw] bg-white p-4 shadow-lg backdrop:bg-ink/40"
        >
          <button
            type="button"
            onClick={closeMenu}
            className="mb-2 min-h-11 rounded-full px-4 text-sm font-semibold hover:bg-sand"
          >
            Close menu
          </button>
          <nav aria-label="Dashboard">
            <NavLinks onNavigate={closeMenu} />
          </nav>
        </dialog>

        <main id="main-content" className="mx-auto max-w-5xl p-4 md:p-8">
          <div className="mb-6 flex flex-col gap-4">
            <AccountMenu />
            <p className="rounded-2xl bg-blush p-4 text-sm text-rose-deep">
              Editing screens are not built yet. Services and Team are
              read-only.
            </p>
          </div>
          <Outlet />
        </main>
      </div>
    </div>
  );
}
