/**
 * Dashboard sections: used for both the navigation and the routes.
 * `area` is the permission a role needs to see the section ("super": owners).
 */
export const PAGES = [
  {
    path: "/",
    title: "Overview",
    area: "bookings",
    plan: "Today's and upcoming bookings, cancellations and simple charts.",
  },
  {
    path: "/pages",
    title: "Website pages",
    area: "pages",
    plan: "Edit the website's pages and sections.",
  },
  {
    path: "/media",
    title: "Images",
    area: "media",
    plan: "Upload and manage images.",
  },
  {
    path: "/bookings",
    title: "Bookings",
    area: "bookings",
    plan: "Calendar and list, search, filters, walk-ins, reschedule and cancel.",
  },
  {
    path: "/services",
    title: "Services",
    area: "services",
    plan: "Names, prices, duration and categories in English and Arabic.",
  },
  {
    path: "/team",
    title: "Team",
    area: "staff",
    plan: "Stylists, their roles and the services they offer.",
  },
  {
    path: "/hours",
    title: "Hours",
    area: "settings",
    plan: "Working hours, breaks, holidays and time off.",
  },
  {
    path: "/accounts",
    title: "Accounts",
    area: "super",
    plan: "Who can sign in, and which stylist each account belongs to.",
  },
  {
    path: "/settings",
    title: "Settings",
    area: "settings",
    plan: "Salon contact details, social links, admins and roles.",
  },
] as const;

export type DashboardPage = (typeof PAGES)[number];
