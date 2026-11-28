import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { z } from "zod";
import { adminRequest, json } from "./api";

const metaSchema = z.object({
  page: z.number(),
  totalPages: z.number(),
  total: z.number(),
});

/** One page of an admin list. `params` are query filters; empty ones are skipped. */
export function useAdminList<T extends z.ZodType>(
  resource: string,
  item: T,
  params: Record<string, string> = {},
) {
  const query = new URLSearchParams(
    Object.entries(params).filter(([, value]) => value),
  ).toString();
  return useQuery({
    queryKey: [resource, "list", query],
    queryFn: async () =>
      z
        .object({ data: z.array(item), meta: metaSchema })
        .parse(await adminRequest(`${resource}?${query}`)),
    placeholderData: keepPreviousData,
  });
}

/** One record for editing; never refreshed underneath the user's typing. */
export function useAdminItem<T extends z.ZodType>(
  path: string,
  schema: T,
  enabled = true,
) {
  return useQuery({
    queryKey: ["item", path],
    queryFn: async (): Promise<z.output<T>> => {
      const reply = z
        .object({ data: z.unknown() })
        .parse(await adminRequest(path));
      return schema.parse(reply.data);
    },
    enabled,
    staleTime: Number.POSITIVE_INFINITY,
    gcTime: 0,
  });
}

/** Creates (no id) or updates a record. */
export function useSaveRecord(resource: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ id, body }: { id: string | undefined; body: unknown }) =>
      adminRequest(
        id ? `${resource}/${id}` : resource,
        json(id ? "PATCH" : "POST", body),
      ),
    onSuccess: () => client.invalidateQueries({ queryKey: [resource] }),
  });
}

export function useRemoveRecord(resource: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      adminRequest(`${resource}/${id}`, { method: "DELETE" }),
    onSuccess: () => client.invalidateQueries({ queryKey: [resource] }),
  });
}
