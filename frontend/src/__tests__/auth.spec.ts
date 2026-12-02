import { describe, it, expect, beforeEach } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

import { useAuthStore } from '../stores/auth'
import router from '../router'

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
