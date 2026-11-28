import { fetchCatalog } from "@salon/shared";
import { useQuery } from "@tanstack/react-query";
import { config } from "@/lib/config";

/** Services and team from the backend, shared and cached across pages. */
export function useCatalog() {
  return useQuery({
    queryKey: ["catalog"],
    queryFn: ({ signal }) => fetchCatalog(config.apiUrl, { signal }),
    staleTime: 60_000,
    retry: 1,
  });
}
