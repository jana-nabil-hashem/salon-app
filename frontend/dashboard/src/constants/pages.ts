import type { IconName } from "@/components/ui/icons";

/**
 * Dashboard sections: used for both the navigation and the routes.
 * `area` is the permission a role needs to see the section ("super": owners).
 * `group` heads the sections in the sidebar.
 */
export const PAGES = [
  {
    path: "/calendar",
    title: "Calendar",
    area: "bookings",
    group: "Salon",
    icon: "calendar",
    plan: "Appointments by day, week and month.",
  },
  {
    path: "/",
    title: "Overview",
    area: "bookings",
    group: "Salon",
    icon: "overview",
    plan: "Today's and upcoming bookings, cancellations and simple charts.",
  },
  {
    path: "/bookings",
    title: "Bookings",
    area: "bookings",
    group: "Salon",
    icon: "list",
    plan: "Search, filters, walk-ins and status changes.",
  },
  {
    path: "/services",
    title: "Services",
    area: "services",
    group: "Salon",
    icon: "scissors",
    plan: "Names, prices, duration and categories in English and Arabic.",
  },
  {
    path: "/team",
    title: "Team",
    area: "staff",
    group: "Salon",
    icon: "team",
    plan: "Stylists, their roles and the services they offer.",
  },
  {
    path: "/hours",
    title: "Hours",
    area: "settings",
    group: "Salon",
    icon: "clock",
    plan: "Working hours, breaks, holidays and time off.",
  },
  {
    path: "/reviews",
    title: "Reviews",
    area: "testimonials",
    group: "Website",
    icon: "star",
    plan: "Client reviews to show on the website.",
  },
  {
    path: "/pages",
    title: "Website pages",
    area: "pages",
    group: "Website",
    icon: "page",
    plan: "Edit the website's pages and sections.",
  },
  {
    path: "/media",
    title: "Images",
    area: "media",
    group: "Website",
    icon: "image",
    plan: "Upload and manage images.",
  },
  {
    path: "/accounts",
    title: "Accounts",
    area: "super",
    group: "Admin",
    icon: "key",
    plan: "Who can sign in, and which stylist each account belongs to.",
  },
  {
    path: "/settings",
    title: "Salon profile",
    area: "settings",
    group: "Admin",
    icon: "settings",
    plan: "Name, logo, colors, contact details and social links.",
  },
] as const satisfies readonly {
  path: string;
  title: string;
  area: string;
  group: string;
  icon: IconName;
  plan: string;
}[];

export type DashboardPage = (typeof PAGES)[number];
