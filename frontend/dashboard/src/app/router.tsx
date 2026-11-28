import { createBrowserRouter } from "react-router";
import { AppLayout } from "@/components/layout/app-layout";
import { NotFoundState, PendingPage, RouteError } from "@/components/ui/states";
import { PAGES } from "@/constants/pages";

// TODO: protect these routes once login is added; they show no data until then.
export const router = createBrowserRouter([
  {
    path: "/",
    element: <AppLayout />,
    errorElement: <RouteError />,
    children: [
      ...PAGES.map((page) => ({
        path: page.path,
        element: <PendingPage key={page.path} page={page} />,
      })),
      { path: "*", element: <NotFoundState /> },
    ],
  },
]);
