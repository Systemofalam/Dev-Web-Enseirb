import { z } from "zod";

export const postFavoriteSchema = z.object({
  tmdbId: z.coerce.number().int().positive(),
  type: z.enum(["movie", "tv"]).default("movie"),
});

export type PostFavoriteInput = z.infer<typeof postFavoriteSchema>;
