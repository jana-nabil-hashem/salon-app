/** Public settings only: everything here is visible in the browser. */
export const config = {
  apiUrl: import.meta.env.VITE_API_URL || "http://localhost:4000",
  websiteUrl: import.meta.env.VITE_WEBSITE_URL || "http://localhost:3001",
} as const;
