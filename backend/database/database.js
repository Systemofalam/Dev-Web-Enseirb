import path from 'node:path'
import dotenv from 'dotenv'
import { PrismaBetterSqlite3 } from '@prisma/adapter-better-sqlite3'
import { PrismaClient } from './generated/prisma/client.ts'
import bcrypt from 'bcrypt'

dotenv.config({ path: path.join(import.meta.dirname, '.env') })

//region Client BDD

// PATH vers la base de données SQLite
const databaseUrl = process.env.DATABASE_URL
// Initialisation de l'adaptateur SQLite pour Prisma avec l'URL de la base de données
const dbPath = path.resolve(import.meta.dirname, databaseUrl.replace('file:', ''))
const adapter = new PrismaBetterSqlite3({ url: dbPath })
// Client Prisma pour interagir avec la base de données
const prisma = new PrismaClient({ adapter })

//endregion

//region Fonctions BDD

/**
 * Crée un nouvel utilisateur en base
 * @param email
 * @param password
 * @returns {Promise<*>}
 */
export async function createUser(email, password) {
    const userExists = await prisma.user.findUnique({ where: { email } });
    if (userExists) {
        return false;
    }
    const passwordHash = await hashPassword(password);
    const user = await prisma.user.create({
        data: {
            email,
            passwordHash,
        },
    });
    return user.id;
}

/**
 * Vérifie les informations de connexion d'un utilisateur
 * @param email
 * @param password
 * @returns {Promise<{success: boolean, msg: string}>} success: true si la connexion est réussie, false sinon. msg contient un message d'erreur ou de succès.
 */
export async function login(email, password) {
    const user = await prisma.user.findUnique({ where: { email } });

    if(!user)
        return {
            success: false,
            msg: 'email ou mot de passe incorrect',
        };

    const isMatch = await comparePassword(password, user.passwordHash);

    if (!isMatch) {
        return {
            success: false,
            msg: 'email ou mot de passe incorrect',
        }
    }

    return {
        success: true,
        msg: 'Connexion réussie',
        userId: user.id,
    }
}

/**
 * Enregistre le refresh token courant d'un utilisateur (écrase l'ancien).
 * Passer null pour le supprimer (ex : logout).
 * @param userId
 * @param refreshToken
 * @returns {Promise<*>}
 */
export async function saveRefreshToken(userId, refreshToken) {
    return prisma.user.update({
        where: { id: userId },
        data: { refreshToken },
    });
}

/**
 * Récupère le refresh token courant d'un utilisateur
 * @param userId
 * @returns {Promise<string|null>} le token stocké, ou null si aucun / utilisateur inexistant
 */
export async function getRefreshToken(userId) {
    const user = await prisma.user.findUnique({ where: { id: userId } });
    return user?.refreshToken ?? null;
}

/**
 * Crée un favori pour un utilisateur
 * @param userId
 * @param tmdbId
 * @param type
 * @param rating
 * @param comment
 * @param title
 * @param poster
 * @returns {Promise<*>}
 */
export async function  createFavorite(userId, tmdbId, type, rating, comment, title, poster) {
    return prisma.favorite.create({
        data: {
            userId,
            tmdbId,
            type,
            rating,
            comment,
            title,
            poster
        },
    })
}

/**
 * Récupère les favoris d'un utilisateur
 * @param userId
 * @returns {Promise<*>}
 */
export async function getFavoritesByUserId(userId) {
    return prisma.favorite.findMany({
        where: {
            userId,
        },
    });
}

/**
 * Supprime un favori d'un utilisateur
 * @param userId
 * @param favoriteId
 * @returns {PrismaPromise<BatchPayload>}
 */
export async function deleteFavoriteById(userId, favoriteId) {
    return prisma.favorite.deleteMany({
        where: {
            id: favoriteId,
            userId: userId,
        },
    });
}

/**
 * Met à jour la note et/ou le commentaire d'un favori de l'utilisateur
 * @param userId
 * @param favoriteId
 * @param data { rating?, comment? }
 * @returns {Promise<*|null>} le favori mis à jour, ou null s'il n'existe pas / n'appartient pas à l'utilisateur
 */
export async function updateFavorite(userId, favoriteId, data) {
    const result = await prisma.favorite.updateMany({
        where: { id: favoriteId, userId },
        data,
    });
    if (result.count === 0) return null;
    return prisma.favorite.findUnique({ where: { id: favoriteId } });
}


//endregion

//region Fonction Bcrypt

/**
 * Hash un mot de passe avec bcrypt
 * @param password
 * @returns {Promise<string>} le hash du mot de passe
 */
async function hashPassword(password) {
    return bcrypt.hash(password, 10); // le salt est généré automatiquement et stocké dans le hash
}

/**
 * Compare un mot de passe avec son hash
 * @param password
 * @param passwordHash
 * @returns {Promise<boolean>} true si le mot de passe correspond au hash, false sinon
 */
async function comparePassword(password, passwordHash) {
    return bcrypt.compare(password, passwordHash);
}

//endregion