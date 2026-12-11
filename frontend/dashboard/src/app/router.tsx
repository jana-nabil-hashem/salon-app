import type { ReactNode } from "react";
import { createBrowserRouter } from "react-router";
import { AppLayout } from "@/components/layout/app-layout";
import { NotFoundState, PendingPage, RouteError } from "@/components/ui/states";
import { PAGES } from "@/constants/pages";
import { AccountsPage } from "@/features/accounts/accounts-page";
import { LoginPage } from "@/features/auth/login-page";
import { RequireAuth } from "@/features/auth/require-auth";
import { BookingsPage } from "@/features/bookings/bookings-page";
import { NewBookingPage } from "@/features/bookings/new-booking-page";
import { HoursPage } from "@/features/hours/hours-page";
import { MediaPage } from "@/features/media/media-page";
import { OverviewPage } from "@/features/overview/overview-page";
import { PageEditor } from "@/features/pages/page-editor";
import { PagesList } from "@/features/pages/pages-list";
import { ServiceEditor, ServicesList } from "@/features/services/service-pages";
import { StaffEditor, TeamList } from "@/features/team/team-pages";

// Pages already connected to the backend; the rest show what is planned.
const CONNECTED: Partial<Record<string, ReactNode>> = {
  "/pages": <PagesList />,
  "/media": <MediaPage />,
  "/": <OverviewPage />,
  "/bookings": <BookingsPage />,
  "/services": <ServicesList />,
  "/team": <TeamList />,
  "/hours": <HoursPage />,
  "/accounts": <AccountsPage />,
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
      ...PAGES.map((page) => ({
        path: page.path,
        element: CONNECTED[page.path] ?? (
          <PendingPage key={page.path} page={page} />
        ),
      })),
      { path: "/pages/:id", element: <PageEditor /> },
      { path: "/bookings/new", element: <NewBookingPage /> },
      { path: "/services/:id", element: <ServiceEditor /> },
      { path: "/team/:id", element: <StaffEditor /> },
      { path: "*", element: <NotFoundState /> },
    ],
  },
]);
