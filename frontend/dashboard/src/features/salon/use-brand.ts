import { useQuery } from "@tanstack/react-query";
import { useEffect } from "react";
import { z } from "zod";
import { config } from "@/lib/config";
import { themeVariables } from "@/shared";

const DEFAULT_NAME = "Salon Jana";
const THEME_KEY = "salon-theme";

const brandSchema = z.object({
  salonName: z.string().optional(),
  logo: z.string().optional(),
  theme: z.string().optional(),
});
export type Brand = z.output<typeof brandSchema>;

/** Puts a color preset on the page and remembers it for the next visit. */
export function applyTheme(theme: string | null | undefined) {
  for (const [name, value] of Object.entries(themeVariables(theme))) {
    document.documentElement.style.setProperty(name, value);
  }
  if (theme) localStorage.setItem(THEME_KEY, theme);
}

/** Before the first request: the last colors seen, so the page does not flash. */
export const applySavedTheme = () =>
  applyTheme(localStorage.getItem(THEME_KEY));

/** The salon's name, logo and colors, as the website shows them. */
export function useBrand() {
  const query = useQuery({
    queryKey: ["brand"],
    queryFn: async (): Promise<Brand> => {
      const response = await fetch(`${config.apiUrl}/api/v1/site?lang=en`, {
        signal: AbortSignal.timeout(30_000),
      });
      if (!response.ok) throw new Error("Site settings unavailable");
      const body = z.object({ data: brandSchema }).parse(await response.json());
      return body.data;
    },
    staleTime: 5 * 60_000,
  });
  const theme = query.data?.theme;

  useEffect(() => {
    if (query.isSuccess) applyTheme(theme);
  }, [query.isSuccess, theme]);

  return {
    name: query.data?.salonName?.trim() || DEFAULT_NAME,
    logo: query.data?.logo || undefined,
  };
}

/** Sets the browser tab title, e.g. "Hours | Salon Jana Dashboard". */
export function useTabTitle(title: string) {
  const { name } = useBrand();
  useEffect(() => {
    document.title = `${title} | ${name} Dashboard`;
  }, [title, name]);
}
