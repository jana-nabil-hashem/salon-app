/** Public settings only: everything here is visible in the browser. */
export const config = {
  apiUrl: import.meta.env.VITE_API_URL || "http://localhost:4000",
} as const;
