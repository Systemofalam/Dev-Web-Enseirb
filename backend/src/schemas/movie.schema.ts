import { z } from "zod";

export const searchMoviesQuerySchema = z.object({
  q: z
    .string({ error: "Query parameter 'q' is required" })
    .trim()
    .min(1, "Query parameter 'q' is required"),
});

export const movieDetailsParamsSchema = z.object({
  type: z.enum(["movie", "tv"], {
    error: "Parameter 'type' must be 'movie' or 'tv'",
  }),
  id: z.coerce
    .number({ error: "Parameter 'id' must be a positive integer" })
    .int("Parameter 'id' must be a positive integer")
    .positive("Parameter 'id' must be a positive integer"),
});

export type SearchMoviesQuery = z.output<typeof searchMoviesQuerySchema>;
export type MovieDetailsParams = z.output<typeof movieDetailsParamsSchema>;
