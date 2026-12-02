import express from "express"
import {createFavorite, deleteFavoriteById, getFavoritesByUserId} from './database/database.js'

const meRouter = express.Router();

meRouter.get('/favorites', async(req, res) => {
    const userId = req.user?.id;
    if (!Number.isInteger(userId) || userId <= 0) {
        return res.status(401).json({error: 'Authentification requise'});
    }

    try {
        const favorites = await getFavoritesByUserId(userId);
        return res.json(favorites);
    } catch (err) {
        console.error(err);
        return res.status(500).json({error: 'Erreur lors de la récupération des favoris'});
    }
});

meRouter.post('/favorites', async(req, res) => {
    const userId = req.user?.id;
    if (!Number.isInteger(userId) || userId <= 0) {
        return res.status(401).json({error: 'Authentification requise'});
    }

    const { tmdbId, type, rating = 0, comment = '', title, poster = null } = req.body ?? {};
    if (!Number.isInteger(tmdbId) || tmdbId <= 0 ||
        !['movie', 'tv'].includes(type) ||
        !Number.isInteger(rating) || rating < 0 || rating > 5 ||
        typeof comment !== 'string' ||
        typeof title !== 'string' || !title.trim() ||
        (poster !== null && typeof poster !== 'string')) {
        return res.status(400).json({error: 'tmdbId, type, title, rating, comment ou poster invalide'});
    }

    try {
        const favorite = await createFavorite(userId, tmdbId, type, rating, comment, title.trim(), poster);
        return res.status(201).json(favorite);
    } catch (err) {
        // P2002 indique que la contrainte unique userId/tmdbId/type a détecté un doublon.
        if (err.code === 'P2002') {
            return res.status(409).json({error: 'Cette œuvre est déjà dans vos favoris'});
        }

        console.error(err);
        return res.status(500).json({error: 'Erreur lors de l\'ajout du favori'});
    }
})

meRouter.delete('/favorites/:id', async(req, res) => {
    const userId = req.user?.id;
    if (!Number.isInteger(userId) || userId <= 0) {
        return res.status(401).json({error: 'Authentification requise'});
    }

    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
        return res.status(404).json({error: 'Favori non trouvé'});
    }

    try {
        const result = await deleteFavoriteById(userId, id);
        if (result.count > 0) {
            return res.status(204).send();
        } else {
            return res.status(404).json({error: 'Favori non trouvé'});
        }
    } catch (err) {
        console.error(err);
        return res.status(500).json({error: 'Erreur lors de la suppression du favori'});
    }
});

export default meRouter;