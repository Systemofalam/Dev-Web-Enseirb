import { z } from "zod";

export const movieParamsSchema = z.object({
  type: z.enum(["movie", "tv"]),
  id: z.coerce.number().int().positive(),
});

export const putRatingSchema = z.object({
  rating: z.number().int().min(1).max(5),
});

export type MovieParams = z.infer<typeof movieParamsSchema>;
export type PutRatingInput = z.infer<typeof putRatingSchema>;
