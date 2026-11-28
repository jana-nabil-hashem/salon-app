import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import { adminRequest, json } from "@/services/api";
import { type PageDraft, pageSchema, toPayload } from "./page-model";

export function usePageList() {
  return useQuery({
    queryKey: ["pages"],
    queryFn: async () =>
      z
        .object({ data: z.array(pageSchema) })
        .parse(await adminRequest("pages?limit=100")).data,
  });
}

export function usePage(id: string) {
  return useQuery({
    queryKey: ["pages", id],
    queryFn: async () =>
      z.object({ data: pageSchema }).parse(await adminRequest(`pages/${id}`))
        .data,
    // A background refresh must never replace text being edited.
    staleTime: Number.POSITIVE_INFINITY,
    gcTime: 0,
  });
}

/** Saves the page and returns it as stored. */
export function useSavePage() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async (page: PageDraft) => {
      const reply = await adminRequest(
        `pages/${page._id}`,
        json("PATCH", toPayload(page)),
      );
      return z.object({ data: pageSchema }).parse(reply).data;
    },
    onSuccess: () =>
      client.invalidateQueries({ queryKey: ["pages"], exact: true }),
  });
}
