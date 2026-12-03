import { Router } from "express";

import { requireAuth } from "../middlewares/auth.middleware.ts";
import { validateRequest } from "../middlewares/validate-request.middleware.ts";
import {
  movieDetailsParamsSchema,
  putRatingSchema,
  searchMoviesQuerySchema,
} from "../schemas/movie.schema.ts";
import { getMovieDetails, searchMovies } from "../services/movie.service.ts";
import { deleteRating, getUserRating, rateMovie } from "../services/ratings.service.ts";
import { isWatched, markAsWatched, unmarkAsWatched } from "../services/watched.service.ts";

export const moviesRouter = Router();

const validateMovieParams = validateRequest("params", movieDetailsParamsSchema);

moviesRouter.get(
  "/search",
  validateRequest("query", searchMoviesQuerySchema),
  async (_req, res) => {
    const result = await searchMovies(res.locals.validated.q);
    res.json(result);
  },
);

moviesRouter.get("/:type/:id", validateMovieParams, async (_req, res) => {
  const { type, id } = res.locals.validated;
  const result = await getMovieDetails(type, id);
  res.json(result);
});

// Watched status

moviesRouter.put("/:type/:id/watched", requireAuth, validateMovieParams, async (req, res) => {
  const { type, id } = res.locals.validated;
  res.status(200).json(await markAsWatched(req.user!.id, id, type));
});

moviesRouter.get("/:type/:id/watched", requireAuth, validateMovieParams, async (req, res) => {
  const { type, id } = res.locals.validated;
  res.status(200).json({ watched: await isWatched(req.user!.id, id, type) });
});

moviesRouter.delete("/:type/:id/watched", requireAuth, validateMovieParams, async (req, res) => {
  const { type, id } = res.locals.validated;
  await unmarkAsWatched(req.user!.id, id, type);
  res.status(204).end();
});

// Rating

moviesRouter.put("/:type/:id/rating", requireAuth, validateMovieParams, async (req, res) => {
  const { type, id } = res.locals.validated;
  const { rating } = putRatingSchema.parse(req.body);
  res.status(200).json(await rateMovie(req.user!.id, id, type, rating));
});

moviesRouter.get("/:type/:id/rating", requireAuth, validateMovieParams, async (req, res) => {
  const { type, id } = res.locals.validated;
  res.status(200).json({ rating: (await getUserRating(req.user!.id, id, type))?.rating ?? null });
});

moviesRouter.delete("/:type/:id/rating", requireAuth, validateMovieParams, async (req, res) => {
  const { type, id } = res.locals.validated;
  await deleteRating(req.user!.id, id, type);
  res.status(204).end();
});
