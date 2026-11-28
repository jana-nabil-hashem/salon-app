import type { ReactNode } from "react";
import { createBrowserRouter } from "react-router";
import { AppLayout } from "@/components/layout/app-layout";
import { NotFoundState, PendingPage, RouteError } from "@/components/ui/states";
import { PAGES } from "@/constants/pages";
import { LoginPage } from "@/features/auth/login-page";
import { RequireAuth } from "@/features/auth/require-auth";
import { ServicesPage, TeamPage } from "@/features/catalog/catalog-pages";
import { MediaPage } from "@/features/media/media-page";
import { PageEditor } from "@/features/pages/page-editor";
import { PagesList } from "@/features/pages/pages-list";

// Pages already connected to the backend; the rest show what is planned.
const CONNECTED: Partial<Record<string, ReactNode>> = {
  "/pages": <PagesList />,
  "/media": <MediaPage />,
  "/services": <ServicesPage />,
  "/team": <TeamPage />,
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
      { path: "*", element: <NotFoundState /> },
    ],
  },
]);
