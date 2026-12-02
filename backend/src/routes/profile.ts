import { Router } from "express";

import { postFavoriteSchema } from "../schemas/profile.schema.ts";
import {
  addMovieToFavorite,
  getFavoriteMovies,
  removeMovieFromFavorite,
} from "../services/favorites.service.ts";
import { authMiddleware } from "../middlewares/auth.middleware.ts";

export const profileRouter: Router = Router();

profileRouter.use(authMiddleware);

profileRouter.get("/favorites", async (req, res) => {
  res.status(200).json(await getFavoriteMovies(req.user.id));
});

profileRouter.post("/favorites", async (req, res) => {
  const { tmdbId, type } = postFavoriteSchema.parse(req.body);
  res.status(201).json(await addMovieToFavorite(req.user.id, tmdbId, type));
});

profileRouter.delete("/favorites/:id", async (req, res) => {
  await removeMovieFromFavorite(req.user.id, req.params.id);
  res.status(204).end();
});
