import { Router } from 'express';
import { addMovieToFavorite, getFavoriteMovies, removeMovieFromFavorite } from '../services/favorites.service';
import { postFavoriteSchema } from '../schemas/profile.schema';

export const profileRouter: Router = Router();

profileRouter.get('/favorites', async (req, res) => {
    return getFavoriteMovies(req.user.id);
});

profileRouter.post('/favorites', async (req, res) => {
    const { tmdbId, type } = postFavoriteSchema.parse(req.body);
    return addMovieToFavorite(req.user.id, tmdbId, type);
});

profileRouter.delete('/favorites', async (req, res) => {
    const { tmdbId, type } = postFavoriteSchema.parse(req.body);
    return removeMovieFromFavorite(req.user.id, tmdbId, type);
});