import type { ReactNode } from "react";
import { createBrowserRouter } from "react-router";
import { AppLayout } from "@/components/layout/app-layout";
import { NotFoundState, PendingPage, RouteError } from "@/components/ui/states";
import { PAGES } from "@/constants/pages";
import { ServicesPage, TeamPage } from "@/features/catalog/catalog-pages";

// Pages already connected to the backend; the rest show what is planned.
const CONNECTED: Partial<Record<string, ReactNode>> = {
  "/services": <ServicesPage />,
  "/team": <TeamPage />,
};

// TODO: protect these routes once login is added; only public data is shown now.
export const router = createBrowserRouter([
  {
    path: "/",
    element: <AppLayout />,
    errorElement: <RouteError />,
    children: [
      ...PAGES.map((page) => ({
        path: page.path,
        element: CONNECTED[page.path] ?? (
          <PendingPage key={page.path} page={page} />
        ),
      })),
      { path: "*", element: <NotFoundState /> },
    ],
  },
]);
