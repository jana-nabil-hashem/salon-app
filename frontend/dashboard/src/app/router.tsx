import type { ReactNode } from "react";
import { createBrowserRouter, Navigate } from "react-router";
import { AppLayout } from "@/components/layout/app-layout";
import {
  AreaGuard,
  NotFoundState,
  PendingPage,
  RouteError,
} from "@/components/ui/states";
import { PAGES } from "@/constants/pages";
import { AccountsPage } from "@/features/accounts/accounts-page";
import { LoginPage } from "@/features/auth/login-page";
import { RequireAuth } from "@/features/auth/require-auth";
import { useSession } from "@/features/auth/use-session";
import { BookingsPage } from "@/features/bookings/bookings-page";
import { NewBookingPage } from "@/features/bookings/new-booking-page";
import { CalendarPage } from "@/features/calendar/calendar-page";
import { HoursPage } from "@/features/hours/hours-page";
import { MediaPage } from "@/features/media/media-page";
import { OverviewPage } from "@/features/overview/overview-page";
import { PageEditor } from "@/features/pages/page-editor";
import { PagesList } from "@/features/pages/pages-list";
import { ReviewsPage } from "@/features/reviews/reviews-page";
import { SalonProfilePage } from "@/features/salon/salon-profile-page";
import { ServiceEditor, ServicesList } from "@/features/services/service-pages";
import { StaffEditor, TeamList } from "@/features/team/team-pages";

/** Stylists start on their calendar; owners on the overview. */
function Home() {
  const { data: session } = useSession();
  return session?.admin.staffId ? (
    <Navigate to="/calendar" replace />
  ) : (
    <OverviewPage />
  );
}

// Pages already connected to the backend; the rest show what is planned.
const CONNECTED: Partial<Record<string, ReactNode>> = {
  "/pages": <PagesList />,
  "/media": <MediaPage />,
  "/": <Home />,
  "/calendar": <CalendarPage />,
  "/bookings": <BookingsPage />,
  "/services": <ServicesList />,
  "/team": <TeamList />,
  "/hours": <HoursPage />,
  "/settings": <SalonProfilePage />,
  "/accounts": <AccountsPage />,
  "/reviews": <ReviewsPage />,
};

export const router = createBrowserRouter([
  { path: "/login", element: <LoginPage />, errorElement: <RouteError /> },
  {
    path: "/",
    element: (
      <RequireAuth>
        <AppLayout />
      </RequireAuth>
    ),
    errorElement: <RouteError />,
    children: [
      // The backend enforces every permission; this only hides sections a
      // role cannot use, also when someone types their address.
      ...PAGES.map((page) => ({
        path: page.path,
        element: (
          <AreaGuard area={page.area}>
            {CONNECTED[page.path] ?? (
              <PendingPage key={page.path} page={page} />
            )}
          </AreaGuard>
        ),
      })),
      {
        path: "/pages/:id",
        element: (
          <AreaGuard area="pages">
            <PageEditor />
          </AreaGuard>
        ),
      },
      {
        path: "/bookings/new",
        element: (
          <AreaGuard area="bookings">
            <NewBookingPage />
          </AreaGuard>
        ),
      },
      {
        path: "/services/:id",
        element: (
          <AreaGuard area="services">
            <ServiceEditor />
          </AreaGuard>
        ),
      },
      {
        path: "/team/:id",
        element: (
          <AreaGuard area="staff">
            <StaffEditor />
          </AreaGuard>
        ),
      },
      { path: "*", element: <NotFoundState /> },
    ],
  },
]);
