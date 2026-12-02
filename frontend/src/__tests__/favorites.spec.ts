import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

import type { CatalogItem } from '../services/catalog'
import { useAuthStore } from '../stores/auth'
import { useFavoritesStore } from '../stores/favorites'
import { useToastStore } from '../stores/toast'

const item: CatalogItem = {
  tmdbId: 550,
  type: 'movie',
  title: 'Fight Club',
  overview: '',
  posterPath: null,
  releaseDate: null,
  rating: 8.4,
  voteCount: 1000,
  genreIds: [18],
}

function lastToast(toast: ReturnType<typeof useToastStore>) {
  return toast.toasts[toast.toasts.length - 1]
}

// Premier appel de fetch : [url, options]
function firstCall(): [string, RequestInit] {
  return fetchMock.mock.calls[0] as unknown as [string, RequestInit]
}

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(body === undefined ? null : JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

let fetchMock: ReturnType<typeof vi.fn<typeof fetch>>

describe('favorites store', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    useAuthStore().setSession({ accessToken: 'token', user: { email: 'alice@example.org' } })
    fetchMock = vi.fn<typeof fetch>()
    vi.stubGlobal('fetch', fetchMock)
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    localStorage.clear()
  })

  it('loads the favorites of the logged-in user', async () => {
    fetchMock.mockResolvedValueOnce(
      jsonResponse([
        {
          id: 'fav1',
          created_at: '2026-11-20T10:00:00.000Z',
          contract: { tmdb_id: 550, type: 'movie' },
        },
      ]),
    )
    const favorites = useFavoritesStore()

    await favorites.load()

    const [, init] = firstCall()
    expect(new Headers(init.headers).get('Authorization')).toBe('Bearer token')
    expect(favorites.entries).toEqual([
      { id: 'fav1', tmdbId: 550, type: 'movie', createdAt: '2026-11-20T10:00:00.000Z' },
    ])
    expect(favorites.isFavorite(550, 'movie')).toBe(true)
  })

  it('adds a favorite and shows a success message', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse({ id: 'fav2' }, 201))
    const favorites = useFavoritesStore()
    const toast = useToastStore()

    await favorites.toggle(item)

    const [url, init] = firstCall()
    expect(url).toMatch(/\/me\/favorites$/)
    expect(JSON.parse(String(init.body))).toEqual({ tmdbId: 550, type: 'movie' })
    expect(favorites.isFavorite(550, 'movie')).toBe(true)
    expect(lastToast(toast)).toMatchObject({ type: 'success' })
    expect(lastToast(toast)?.message).toContain('ajouté')
  })

  it('removes an existing favorite when toggled again', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse(undefined, 204))
    const favorites = useFavoritesStore()
    favorites.entries = [{ id: 'fav1', tmdbId: 550, type: 'movie', createdAt: null }]

    await favorites.toggle(item)

    const [url, init] = firstCall()
    expect(url).toMatch(/\/me\/favorites\/fav1$/)
    expect(init.method).toBe('DELETE')
    expect(favorites.isFavorite(550, 'movie')).toBe(false)
  })

  it('shows an error message when the request fails', async () => {
    fetchMock.mockResolvedValueOnce(
      jsonResponse({ error: { message: 'Route not found', code: 'ROUTE_NOT_FOUND' } }, 404),
    )
    const favorites = useFavoritesStore()
    const toast = useToastStore()

    await favorites.toggle(item)

    expect(favorites.isFavorite(550, 'movie')).toBe(false)
    expect(lastToast(toast)).toMatchObject({ type: 'error' })
  })
})
