import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

import { useAuthStore } from '../stores/auth'
import router from '../router'

function jsonResponse(status: number, body?: unknown): Response {
  return new Response(body === undefined ? null : JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

describe('auth API calls', () => {
  beforeEach(() => {
    localStorage.clear()
    setActivePinia(createPinia())
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('login maps the snake_case tokens returned by the backend into the session', async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValue(jsonResponse(200, { token: 'access', refresh_token: 'refresh' }))
    vi.stubGlobal('fetch', fetchMock)

    const auth = useAuthStore()
    await auth.login('alice@example.org', 'Passw0rd!')

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit]
    expect(url).toMatch(/\/auth\/login$/)
    expect(JSON.parse(init.body as string)).toEqual({
      email: 'alice@example.org',
      password: 'Passw0rd!',
    })
    expect(auth.isAuthenticated).toBe(true)
    expect(auth.accessToken).toBe('access')
    expect(auth.refreshToken).toBe('refresh')
    expect(auth.user?.email).toBe('alice@example.org')
  })

  it('register sends confirmPassword, then logs the user in', async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(jsonResponse(201, { id: '1', email: 'bob@example.org' }))
      .mockResolvedValueOnce(jsonResponse(200, { token: 'access', refresh_token: 'refresh' }))
    vi.stubGlobal('fetch', fetchMock)

    const auth = useAuthStore()
    await auth.register('bob@example.org', 'Passw0rd!', 'Passw0rd!')

    const [registerUrl, registerInit] = fetchMock.mock.calls[0] as [string, RequestInit]
    expect(registerUrl).toMatch(/\/auth\/register$/)
    expect(JSON.parse(registerInit.body as string)).toEqual({
      email: 'bob@example.org',
      password: 'Passw0rd!',
      confirmPassword: 'Passw0rd!',
    })
    const [loginUrl] = fetchMock.mock.calls[1] as [string]
    expect(loginUrl).toMatch(/\/auth\/login$/)
    expect(auth.isAuthenticated).toBe(true)
  })

  it('surfaces a readable message when the credentials are invalid', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        jsonResponse(401, {
          error: { message: 'Invalid credentials', code: 'INVALID_CREDENTIALS' },
        }),
      ),
    )

    const auth = useAuthStore()
    await expect(auth.login('alice@example.org', 'wrong')).rejects.toThrow(
      'Email ou mot de passe incorrect.',
    )
    expect(auth.isAuthenticated).toBe(false)
  })

  it('surfaces a readable message when the email is already registered', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        jsonResponse(409, {
          error: { message: 'Email already exists', code: 'ACCOUNT_ALREADY_EXISTS' },
        }),
      ),
    )

    const auth = useAuthStore()
    await expect(auth.register('alice@example.org', 'Passw0rd!', 'Passw0rd!')).rejects.toThrow(
      'Un compte existe déjà avec cette adresse email.',
    )
    expect(auth.isAuthenticated).toBe(false)
  })
})

describe('auth store', () => {
  beforeEach(() => {
    localStorage.clear()
    setActivePinia(createPinia())
  })

  it('is not authenticated without a session', () => {
    const auth = useAuthStore()
    expect(auth.isAuthenticated).toBe(false)
  })

  it('stores the session and persists it in localStorage', () => {
    const auth = useAuthStore()
    auth.setSession({
      accessToken: 'access',
      refreshToken: 'refresh',
      user: { email: 'alice@example.org' },
    })

    expect(auth.isAuthenticated).toBe(true)
    expect(localStorage.getItem('seenflix.accessToken')).toBe('access')
    expect(localStorage.getItem('seenflix.refreshToken')).toBe('refresh')

    // Une nouvelle instance de store (ex. rechargement de la page) retrouve la session
    setActivePinia(createPinia())
    const reloaded = useAuthStore()
    expect(reloaded.isAuthenticated).toBe(true)
    expect(reloaded.user?.email).toBe('alice@example.org')
  })

  it('clears the session on logout', () => {
    const auth = useAuthStore()
    auth.setSession({
      accessToken: 'access',
      refreshToken: 'refresh',
      user: { email: 'alice@example.org' },
    })

    auth.logout()

    expect(auth.isAuthenticated).toBe(false)
    expect(auth.user).toBeNull()
    expect(localStorage.getItem('seenflix.accessToken')).toBeNull()
    expect(localStorage.getItem('seenflix.refreshToken')).toBeNull()
    expect(localStorage.getItem('seenflix.user')).toBeNull()
  })
})

describe('route guard', () => {
  beforeEach(() => {
    localStorage.clear()
    setActivePinia(createPinia())
  })

  it('redirects a protected page to login when not authenticated', async () => {
    await router.push('/favorites')

    expect(router.currentRoute.value.name).toBe('login')
    expect(router.currentRoute.value.query.redirect).toBe('/favorites')
  })

  it('lets an authenticated user reach a protected page', async () => {
    useAuthStore().setSession({ accessToken: 'access' })

    await router.push('/profile')

    expect(router.currentRoute.value.name).toBe('profile')
  })
})
