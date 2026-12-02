// Appels HTTP vers les endpoints protégés des favoris (cf. backend/src/routes/profile.ts) :
//   GET    /me/favorites         -> liste des favoris (avec leur contrat : tmdb_id, type)
//   POST   /me/favorites         -> ajoute un favori { tmdbId, type } (201)
//   DELETE /me/favorites/:id     -> retire un favori (204)
//
// Le backend convertit les clés en snake_case dans les réponses : on lit donc `tmdb_id`, `contract`, etc.

import type { MediaType } from './catalog'
import { ApiError, NETWORK_ERROR_MESSAGE, readApiError } from './api-errors'

const API_URL = (import.meta.env.VITE_API_URL ?? 'http://localhost:3000').replace(/\/$/, '')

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

async function request(path: string, token: string, init: RequestInit = {}): Promise<Response> {
  let response: Response
  try {
    response = await fetch(`${API_URL}${path}`, {
      ...init,
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
    })
  } catch {
    throw new ApiError(NETWORK_ERROR_MESSAGE, 0)
  }

  if (!response.ok) {
    const { message, code } = await readApiError(response)
    throw new ApiError(message, response.status, code)
  }
  return response
}

// GET /me/favorites
export async function fetchFavorites(token: string): Promise<FavoriteEntry[]> {
  const response = await request('/me/favorites', token)
  const data = (await response.json()) as ApiFavorite[]
  return data.map((favorite) => ({
    id: favorite.id,
    tmdbId: favorite.contract.tmdb_id,
    type: favorite.contract.type,
    createdAt: favorite.created_at ?? null,
  }))
}

// POST /me/favorites
export async function createFavorite(
  token: string,
  tmdbId: number,
  type: MediaType,
): Promise<FavoriteEntry> {
  const response = await request('/me/favorites', token, {
    method: 'POST',
    body: JSON.stringify({ tmdbId, type }),
  })
  const data = (await response.json()) as { id: string; created_at?: string }
  return { id: data.id, tmdbId, type, createdAt: data.created_at ?? null }
}

// DELETE /me/favorites/:id
export async function deleteFavorite(token: string, id: string): Promise<void> {
  await request(`/me/favorites/${encodeURIComponent(id)}`, token, { method: 'DELETE' })
}
