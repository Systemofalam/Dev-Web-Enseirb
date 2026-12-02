// Appels HTTP vers les endpoints protégés des favoris (cf. backend/src/routes/profile.ts) :
//   GET    /me/favorites         -> liste des favoris (avec leur contrat : tmdb_id, type)
//   POST   /me/favorites         -> ajoute un favori { tmdbId, type } (201)
//   DELETE /me/favorites/:id     -> retire un favori (204)
//
// Le backend convertit les clés en snake_case dans les réponses : on lit donc `tmdb_id`, `contract`, etc.
// Le token est ajouté par le client HTTP (cf. http.ts).

import type { MediaType } from './catalog'
import { apiRequest } from './http'

// Favori tel qu'il est utilisé par l'interface : l'identifiant sert à le supprimer
export type FavoriteEntry = {
  id: string
  tmdbId: number
  type: MediaType
  // Date d'ajout (ISO 8601), utilisée par le résumé d'activité du profil
  createdAt: string | null
}

type ApiFavorite = {
  id: string
  created_at?: string
  contract: { tmdb_id: number; type: MediaType }
}

// GET /me/favorites
export async function fetchFavorites(): Promise<FavoriteEntry[]> {
  const data = await apiRequest<ApiFavorite[]>('/me/favorites', { auth: true })
  return data.map((favorite) => ({
    id: favorite.id,
    tmdbId: favorite.contract.tmdb_id,
    type: favorite.contract.type,
    createdAt: favorite.created_at ?? null,
  }))
}

// POST /me/favorites
export async function createFavorite(tmdbId: number, type: MediaType): Promise<FavoriteEntry> {
  const data = await apiRequest<{ id: string; created_at?: string }>('/me/favorites', {
    method: 'POST',
    body: { tmdbId, type },
    auth: true,
  })
  return { id: data.id, tmdbId, type, createdAt: data.created_at ?? null }
}

// DELETE /me/favorites/:id
export async function deleteFavorite(id: string): Promise<void> {
  await apiRequest(`/me/favorites/${encodeURIComponent(id)}`, { method: 'DELETE', auth: true })
}
