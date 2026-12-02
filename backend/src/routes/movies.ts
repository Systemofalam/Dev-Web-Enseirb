import { ValidationError } from "@errors/index";
import { requireAuth } from "@middlewares/auth.middleware";
import { movieParamsSchema, putRatingSchema } from "@schemas/movie.schema";
import { getMovieDetails, searchMovies } from "@services/movie.service";
import { deleteRating, getUserRating, rateMovie } from "@services/ratings.service";
import { isWatched, markAsWatched, unmarkAsWatched } from "@services/watched.service";
import { Router, type Request, type Response } from "express";

export const moviesRouter = Router();

moviesRouter.get("/search", async (req, res, next) => {
  try {
    const rawQuery = req.query.q;

    if (typeof rawQuery !== "string" || !rawQuery.trim()) {
      throw new ValidationError("Query parameter 'q' is required");
    }

    const result = await searchMovies(rawQuery);
    res.json(result);
  } catch (error) {
    next(error);
  }
});

moviesRouter.get("/:type/:id", async (req: Request, res: Response, next) => {
  try {
    const { type, id: rawId } = req.params;

    if (type !== "movie" && type !== "tv") {
      throw new ValidationError("Parameter 'type' must be 'movie' or 'tv'");
    }

    const id = Number(rawId);
    if (!Number.isInteger(id) || id <= 0) {
      throw new ValidationError("Parameter 'id' must be a positive integer");
    }

    const result = await getMovieDetails(type, id);
    res.json(result);
  } catch (error) {
    next(error);
  }
});

moviesRouter.put("/:type/:id/watched", requireAuth, async (req, res) => {
  const { type, id } = movieParamsSchema.parse(req.params);
  res.status(200).json(await markAsWatched(req.user!.id, id, type));
});

moviesRouter.get("/:type/:id/watched", requireAuth, async (req, res) => {
  const { type, id } = movieParamsSchema.parse(req.params);
  res.status(200).json({ watched: await isWatched(req.user!.id, id, type) });
});

moviesRouter.delete("/:type/:id/watched", requireAuth, async (req, res) => {
  const { type, id } = movieParamsSchema.parse(req.params);
  await unmarkAsWatched(req.user!.id, id, type);
  res.status(204).end();
});

moviesRouter.put("/:type/:id/rating", requireAuth, async (req, res) => {
  const { type, id } = movieParamsSchema.parse(req.params);
  const { rating } = putRatingSchema.parse(req.body);
  res.status(200).json(await rateMovie(req.user!.id, id, type, rating));
});

moviesRouter.get("/:type/:id/rating", requireAuth, async (req, res) => {
  const { type, id } = movieParamsSchema.parse(req.params);
  res.status(200).json({ rating: (await getUserRating(req.user!.id, id, type))?.rating ?? null });
});

moviesRouter.delete("/:type/:id/rating", requireAuth, async (req, res) => {
  const { type, id } = movieParamsSchema.parse(req.params);
  await deleteRating(req.user!.id, id, type);
  res.status(204).end();
});
