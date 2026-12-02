import { Router } from "express";

import { validateRequest } from "../middlewares/validate-request.middleware.ts";
import { movieDetailsParamsSchema, searchMoviesQuerySchema } from "../schemas/movie.schema.ts";
import { getMovieDetails, searchMovies } from "../services/movie.service.ts";

export const moviesRouter = Router();

moviesRouter.get(
  "/search",
  validateRequest("query", searchMoviesQuerySchema),
  async (_req, res) => {
    const result = await searchMovies(res.locals.validated.q);
    res.json(result);
  },
);

moviesRouter.get(
  "/:type/:id",
  validateRequest("params", movieDetailsParamsSchema),
  async (_req, res) => {
    const { type, id } = res.locals.validated;
    const result = await getMovieDetails(type, id);
    res.json(result);
  },
);
