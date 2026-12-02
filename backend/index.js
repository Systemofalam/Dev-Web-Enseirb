import express from 'express';
import faker from 'faker';
import cors from 'cors';
import dotenv from 'dotenv';
import meRouter from './favorite.js';
import jwt from 'jsonwebtoken';
import { createUser, login } from './database/database.js';

// config des variables d'environnement
dotenv.config({ path: '../.env'});
// Initialisation serveur
const app = express();
const authRouter = express.Router();
const mediaRouter = express.Router();
app.use(express.json());
// config port d'écoute
const PORT = process.env.PORT ?? 3000;
// Sécurité
app.use(cors());
// Configuration Faker
faker.locale = 'fr';
// cache en RAM
const cache = new Map();
const TTL = 10 * 60 * 1000; // 10m * 60s * 1000ms
// création de la route /auth et /media
app.use('/auth', authRouter);
app.use('/movies', moviesRouter);
app.use('/me', meRouter);

// middleware pour s'authentifier
function authenticate(req, res, next) {
    // header attendu : "Authorization: Bearer <token>"
    const [scheme, token] = (req.headers.authorization ?? '').split(' ');
    if (scheme !== 'Bearer' || !token) {
        return res.status(401).json({ error: 'token manquant' });
    }
    try {
        const payload = jwt.verify(token, process.env.JWT_SECRET);
        req.userId = payload.userId; // disponible dans la route
        next();
    } catch {
        return res.status(401).json({ error: 'token invalide ou expiré' });
    }
}

authRouter.post('/register', async (req, res) => {
    const {email, password} = req.body ?? {};
    if (typeof email !== 'string' || typeof password !== 'string' || !email.trim() || !password) {
        return res.status(400).json({error: "un email et un mot de passe sont requis"});
    }

    const cleanEmail = email.trim().toLowerCase();
    try {
        const createUserReturn = await createUser(cleanEmail, password);
        if (!createUserReturn) {
            return res.status(409).json({error: "email déjà utilisé"});
        }
        const user = cleanEmail.split("@")[0];
        res.status(201).json({message: `bienvenue sur notre site ${user}`});
    } catch (err) {
        console.error(err);
        return res.status(500).json({error: "erreur serveur lors de l'inscription"});
    }   
});

authRouter.post('/login', async (req, res) => {
    const {email, password} = req.body ?? {};
    if (typeof email !== 'string' || typeof password !== 'string' || !email.trim() || !password) {
        return res.status(400).json({error: "un email et un mot de passe sont requis"});
    }
    
    const cleanEmail = email.trim().toLowerCase();
    try {
        const {success, msg, userId} = await login(cleanEmail, password);
        if (!success) {
            return res.status(401).json({error: msg});
        }
        const accessToken = jwt.sign({userId}, process.env.JWT_SECRET, {expiresIn: '1h'});
        res.status(200).json({accessToken, message: msg});
    } catch (err) {
        console.error(err);
        return res.status(500).json({error: "erreur serveur lors de la connexion"});
    }
});

authRouter.post('/refresh', (req, res) => {
    res.status(501).json({error: "en cours d'implémentation"});
});

mediaRouter.get('/search', async (req, res) => {
    const start = performance.now();
    try {
        const {q} = req.query;
        if (typeof q !== 'string' || !q.trim()) {
            return res.status(400).json({ error: 'Paramètre q requis'});
        }
        const key = q.trim().toLowerCase();
        const hit = cache.get(key);
        if (hit && (Date.now() - hit.time) < TTL) {
            console.log(`Temps de réponse avec cache : ${performance.now() - start} ms`);
            return res.json(hit.data);
        }
        const params = new URLSearchParams({ query: q.trim(), language: 'fr-FR' });
        const TMDBres = await fetch(`https://api.themoviedb.org/3/search/multi?${params}`, {
            headers: {Authorization: `Bearer ${process.env.API_READ_ACCESS_TOKEN}`}
        });

        if (!TMDBres.ok) return res.status(502).json({error: `TMDB a répondu ${TMDBres.status}`});
        const data = await TMDBres.json();
        const media = data.results
            .filter((m) => m.media_type === 'movie' || m.media_type === 'tv')
            .map(toMedia);
        if (cache.size >= 500) cache.delete(cache.keys().next().value); // supprime la plus ancienne
        cache.delete(key);
        cache.set(key, {data: media, time: Date.now()});
        console.log(`Temps de réponse sans cache : ${performance.now() - start} ms`);
        res.json(media);
    } catch (err) {
        console.error(err);
        res.status(500).json({error: 'Erreur lors de la recherche de media'});
    }
});

const IMG_BASE = 'https://image.tmdb.org/t/p/w500';
const toMedia = (m) => ({
    id: m.id,
    type: m.media_type,                              // 'movie' | 'tv'
    title: m.title ?? m.name,                        // film → title, série → name
    overview: m.overview,
    releaseDate: m.release_date ?? m.first_air_date,
    rating: m.vote_average,
    poster: m.poster_path ? IMG_BASE + m.poster_path : null,
});


app.listen(PORT, () => {
    console.log(`Serveur démarré sur http://localhost:${PORT}`);
});
