import createMiddleware from "next-intl/middleware";
import { routing } from "./i18n/routing";

/** Redirects to /en or /ar based on the URL, saved choice or browser language. */
export default createMiddleware(routing);

export const config = {
  matcher: "/((?!api|_next|_vercel|.*\\..*).*)",
};
