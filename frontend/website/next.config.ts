import { resolve } from "node:path";
import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=()",
  },
];

const apiUrl = new URL(process.env.API_URL ?? "http://localhost:4000");
const isLocalApi = ["localhost", "127.0.0.1"].includes(apiUrl.hostname);

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [new URL("/uploads/**", apiUrl)],
    // Only while the backend runs on this computer.
    dangerouslyAllowLocalIP: isLocalApi,
  },
  poweredByHeader: false,
  turbopack: {
    // This app is self-contained, with its own node_modules.
    root: resolve(process.cwd()),
    rules: {
      "*.css": { loaders: ["@tailwindcss/turbopack"], as: "*.css" },
    },
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default createNextIntlPlugin("./src/i18n/request.ts")(nextConfig);
