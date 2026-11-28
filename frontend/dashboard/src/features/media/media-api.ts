import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { z } from "zod";
import { config } from "@/lib/config";
import { adminRequest, json } from "@/services/api";

const mediaSchema = z.object({
  _id: z.string(),
  filename: z.string(),
  originalName: z.string(),
  size: z.number(),
  alt: z.object({ en: z.string(), ar: z.string().optional() }).optional(),
});
export type Media = z.infer<typeof mediaSchema>;

const listSchema = z.object({
  data: z.array(mediaSchema),
  meta: z.object({
    page: z.number(),
    totalPages: z.number(),
    total: z.number(),
  }),
});

export const MAX_BYTES = 5 * 1024 * 1024;
export const ACCEPTED = ["image/jpeg", "image/png", "image/webp"];

export const imageUrl = (filename: string): string =>
  `${config.apiUrl}/uploads/${encodeURIComponent(filename)}`;

export function useMediaList(page: number, term: string) {
  return useQuery({
    queryKey: ["media", page, term],
    queryFn: async () => {
      const query = new URLSearchParams({ page: String(page), limit: "18" });
      if (term) query.set("term", term);
      return listSchema.parse(await adminRequest(`media?${query}`));
    },
    placeholderData: keepPreviousData,
  });
}

const useRefreshingMutation = <T>(run: (input: T) => Promise<unknown>) => {
  const client = useQueryClient();
  return useMutation({
    mutationFn: run,
    onSuccess: () => client.invalidateQueries({ queryKey: ["media"] }),
  });
};

/** Uploads one image and returns its stored record. */
export function useUpload() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async (file: File) => {
      if (!ACCEPTED.includes(file.type)) {
        throw new Error("Choose a JPG, PNG or WebP image.");
      }
      if (file.size > MAX_BYTES) {
        throw new Error("The image must be 5 MB or smaller.");
      }
      const body = new FormData();
      body.append("image", file);
      const reply = await adminRequest("media", { method: "POST", body });
      return z.object({ data: mediaSchema }).parse(reply).data;
    },
    onSuccess: () => client.invalidateQueries({ queryKey: ["media"] }),
  });
}

export const useSaveAlt = () =>
  useRefreshingMutation((input: { id: string; en: string; ar: string }) =>
    adminRequest(
      `media/${input.id}`,
      json("PATCH", { alt: { en: input.en, ar: input.ar } }),
    ),
  );

export const useDeleteMedia = () =>
  useRefreshingMutation((id: string) =>
    adminRequest(`media/${id}`, { method: "DELETE" }),
  );
