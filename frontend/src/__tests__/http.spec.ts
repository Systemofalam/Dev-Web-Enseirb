import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

import { useAuthStore } from '../stores/auth'
import { fetchFavorites } from '../services/favorites'

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(body === undefined ? null : JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

function bearerOf(init: RequestInit): string | null {
  return new Headers(init.headers).get('Authorization')
}

describe('HTTP client: refresh on 401', () => {
  beforeEach(() => {
    localStorage.clear()
    setActivePinia(createPinia())
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('refreshes the session once and replays the protected request', async () => {
    const auth = useAuthStore()
    auth.setSession({ accessToken: 'old', refreshToken: 'r1' })

    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(
        jsonResponse({ error: { message: 'Invalid token', code: 'INVALID_TOKEN' } }, 401),
      )
      .mockResolvedValueOnce(jsonResponse({ token: 'new', refresh_token: 'r2' }))
      .mockResolvedValueOnce(jsonResponse([]))
    vi.stubGlobal('fetch', fetchMock)

    await expect(fetchFavorites()).resolves.toEqual([])

    const [refreshUrl, refreshInit] = fetchMock.mock.calls[1] as [string, RequestInit]
    expect(refreshUrl).toMatch(/\/auth\/refresh$/)
    expect(JSON.parse(refreshInit.body as string)).toEqual({ refreshToken: 'r1' })

    const [, replayInit] = fetchMock.mock.calls[2] as [string, RequestInit]
    expect(bearerOf(replayInit)).toBe('Bearer new')
    expect(auth.accessToken).toBe('new')
    expect(auth.refreshToken).toBe('r2')
    expect(auth.isAuthenticated).toBe(true)
  })

  it('ends the session when the refresh token is refused', async () => {
    const auth = useAuthStore()
    auth.setSession({ accessToken: 'old', refreshToken: 'r1' })

    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(
        jsonResponse({ error: { message: 'Invalid token', code: 'INVALID_TOKEN' } }, 401),
      )
      .mockResolvedValueOnce(
        jsonResponse({ error: { message: 'Invalid token', code: 'INVALID_TOKEN' } }, 401),
      )
    vi.stubGlobal('fetch', fetchMock)

    await expect(fetchFavorites()).rejects.toMatchObject({ status: 401 })
    expect(fetchMock).toHaveBeenCalledTimes(2)
    expect(auth.isAuthenticated).toBe(false)
    expect(localStorage.getItem('seenflix.refreshToken')).toBeNull()
  })
})
