/** Server-side settings; read them here, never directly in components. */
export const config = {
  siteUrl: process.env.SITE_URL ?? "http://localhost:3001",
  apiUrl: process.env.API_URL ?? "http://localhost:4000",
  allowIndexing: process.env.ALLOW_INDEXING === "true",
  legacyBookingUrl:
    process.env.LEGACY_BOOKING_URL ?? "http://localhost:3000/book",
} as const;
