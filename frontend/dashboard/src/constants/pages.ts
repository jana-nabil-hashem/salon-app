/** Dashboard sections: used for both the navigation and the routes. */
export const PAGES = [
  {
    path: "/",
    title: "Overview",
    plan: "Today's and upcoming bookings, cancellations and simple charts.",
  },
  {
    path: "/pages",
    title: "Website pages",
    plan: "Edit the website's pages and sections.",
  },
  {
    path: "/media",
    title: "Images",
    plan: "Upload and manage images.",
  },
  {
    path: "/bookings",
    title: "Bookings",
    plan: "Calendar and list, search, filters, walk-ins, reschedule and cancel.",
  },
  {
    path: "/services",
    title: "Services",
    plan: "Names, prices, duration and categories in English and Arabic.",
  },
  {
    path: "/team",
    title: "Team",
    plan: "Stylists, their roles and the services they offer.",
  },
  {
    path: "/hours",
    title: "Hours",
    plan: "Working hours, breaks, holidays and time off.",
  },
  {
    path: "/settings",
    title: "Settings",
    plan: "Salon details, cancellation cutoff, reminders and email status.",
  },
] as const;

export type DashboardPage = (typeof PAGES)[number];
